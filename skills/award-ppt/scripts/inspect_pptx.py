"""Read-only PPTX triage. Numbers are candidates, never automatic edits."""
import argparse
import collections
import hashlib
import json
import posixpath
import re
import zipfile
from urllib.parse import unquote
from xml.etree import ElementTree as ET

P = '{http://schemas.openxmlformats.org/presentationml/2006/main}'
A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'


MEDIA = ('.mp3', '.wav', '.m4a', '.mp4', '.mov', '.wma', '.avi', '.aac', '.webm', '.m4v')


def relationships(archive, files):
    targets = collections.defaultdict(dict)
    outside = collections.Counter()
    broken = []
    for name in sorted(files):
        if not name.endswith('.rels'):
            continue
        base, relname = posixpath.split(name)
        base = posixpath.dirname(base)
        source = posixpath.join(base, relname[:-5])
        for rel in ET.fromstring(archive.read(name)):
            raw = rel.get('Target', '')
            if rel.get('TargetMode') == 'External' or re.match(r'^[a-zA-Z][\w+.-]*:', raw):
                outside[rel.get('Type', '').split('/')[-1]] += 1
                continue
            path = unquote(raw.split('#')[0])
            target = posixpath.normpath(posixpath.join(base, path)).lstrip('/') if path else source
            targets[source][rel.get('Id')] = target
            if target not in files:
                broken.append([source, rel.get('Id')])
    return targets, outside, broken


def font_names(root):
    for tag in ('latin', 'ea', 'cs', 'sym', 'buFont'):
        for node in root.iter(A + tag):
            face = node.get('typeface', '').strip()
            if face and not face.startswith('+'):
                yield face


NUMBER = re.compile(r'[-+]?\d+(?:[.,]\d+)*%?')
PLACEHOLDER = re.compile(r'(?i)(?:[xｘ]{2,}|待定|待填|待补|待核|TBD|[?？]{2,}|^[-—…]+$)')


def numeric_slots(root):
    # Keep nonnumeric destinations, so deletion and placeholder replacement are visible.
    slots = []

    def collect(body, meta, cell=None):
        if meta is None:
            return
        name = meta.get('name', '').strip()
        paragraphs = body.findall(A + 'p') if body is not None else []
        for i, para in enumerate(paragraphs or [None], 1):
            text = '' if para is None else ''.join(t.text or '' for t in para.iter(A + 't'))
            line = re.sub(r'\s+', '', text)
            loc = {'id': meta.get('id'), 'paragraph': i}
            if cell:
                loc['row'], loc['column'] = cell
            reason = 'blank' if not line else 'placeholder' if PLACEHOLDER.search(line) else None
            slots.append({'key': (name, cell, i) if name else None, 'location': loc,
                          'pattern': NUMBER.sub('#', line) if not cell else None,
                          'numbers': NUMBER.findall(line), 'reason': reason})

    for shape in root.iter(P + 'sp'):
        collect(shape.find(P + 'txBody'), shape.find(P + 'nvSpPr/' + P + 'cNvPr'))
    for frame in root.iter(P + 'graphicFrame'):
        meta = frame.find(P + 'nvGraphicFramePr/' + P + 'cNvPr')
        for table in frame.iter(A + 'tbl'):
            for r, row in enumerate(table.findall(A + 'tr'), 1):
                for c, cell in enumerate(row.findall(A + 'tc'), 1):
                    collect(cell.find(A + 'txBody'), meta, (r, c))
    return slots


def match_slots(before, after):
    # Match names first. A cell address alone never identifies a table.
    matches, used = {}, set()
    for field in ('key', 'pattern'):
        def index(items, taken):
            keys = collections.defaultdict(list)
            for i, item in enumerate(items):
                key = item[field]
                if i not in taken and key and key != '#' and (field == 'key' or item['numbers']):
                    keys[key].append(i)
            return keys
        left, right = index(before, matches), index(after, used)
        for key, src in left.items():
            dst = right.get(key, [])
            if len(src) == len(dst) == 1:
                matches[src[0]] = dst[0]
                used.add(dst[0])
    return matches


def compare_states(pages, slots, reviews=None, coverage=None):
    changes = []
    for left, right in zip(pages, pages[1:]):
        before, after = slots[left], slots[right]
        matches = match_slots(before, after)
        checked, pending = [], []
        for i, old in enumerate(before):
            if not old['numbers']:
                continue
            new = after[matches[i]] if i in matches else None
            pair = [old['location'], new['location'] if new else None]
            reason = new['reason'] if new else 'unmatched'
            if reason or not new['numbers']:
                pending.append({'pages': [left, right], 'objects': pair,
                                'reason': reason or 'number_removed'})
                continue
            checked.append(pair)
            if old['numbers'] != new['numbers']:
                changes.append({'pages': [left, right], 'objects': pair,
                                'numbers': [old['numbers'], new['numbers']]})
        if reviews is not None:
            reviews.extend(pending)
        if coverage is not None:
            coverage.append({'pages': [left, right], 'compared': len(checked),
                             'needs_review': len(pending), 'compared_objects': checked})
    return changes


def inspect(archive, groups):
    files = set(archive.namelist())
    rel, outside, broken = relationships(archive, files)
    key = 'ppt/presentation.xml'
    deck = ET.fromstring(archive.read(key))
    order = [rel[key].get(e.get(R + 'id')) for e in deck.findall(P + 'sldIdLst/' + P + 'sldId')]
    if not order:
        raise ValueError('未找到可解析的演示顺序，请检查格式及命名空间')
    requested = {n for g in groups for n in g}
    if any(n < 1 or n > len(order) for n in requested):
        raise ValueError('状态页码超出范围，当前共 %d 页' % len(order))
    size = deck.find(P + 'sldSz')
    fonts = {}
    for entry in deck.iter(P + 'embeddedFont'):
        face = entry.find(P + 'font')
        if face is not None:
            fonts[face.get('typeface', '')] = [
                elem.tag.split('}')[-1] for elem in entry
                if rel[key].get(elem.get(R + 'id')) in files]
    face_pages = collections.defaultdict(set)
    image_pages = collections.defaultdict(set)
    digests, slots = {}, {}
    timings, transitions, hidden, dangling, large, missing, duplicates = [], [], [], [], [], [], []
    media_refs = collections.defaultdict(list)
    for index, path in enumerate(order, 1):
        if path not in files:
            missing.append(index)
            continue
        root = ET.fromstring(archive.read(path))
        used = {value for el in root.iter() for attr, value in el.attrib.items() if attr.startswith(R)}
        for media in sorted({rel[path].get(rid, '') for rid in used}):
            if media in files and media.lower().endswith(MEDIA):
                media_refs[media].append(index)
        if index in requested:
            slots[index] = numeric_slots(root)
        if root.get('show') in ('0', 'false'):
            hidden.append(index)
        if root.find(P + 'timing') is not None:
            timings.append(index)
        if any(True for _ in root.iter(P + 'transition')):
            transitions.append(index)
        ids = collections.Counter(el.get('id') for el in root.iter(P + 'cNvPr'))
        if any(count > 1 for count in ids.values()):
            duplicates.append(index)
        for target in root.iter(P + 'spTgt'):
            if target.get('spid') not in ids:
                dangling.append([index, target.get('spid')])
        for face in font_names(root):
            face_pages[face].add(index)
        for child in set(rel[path].values()):
            if child.startswith('ppt/charts/') and child.endswith('.xml') and child in files:
                for face in font_names(ET.fromstring(archive.read(child))):
                    face_pages[face].add(index)
        for pic in root.iter(P + 'pic'):
            blip = pic.find('.//' + A + 'blip')
            if blip is None:
                continue
            media = rel[path].get(blip.get(R + 'embed'))
            if media not in files:
                continue
            if media not in digests:
                digests[media] = hashlib.sha256(archive.read(media)).digest()
            image_pages[digests[media]].add(index)
        if size is not None:
            for pic in root.findall(P + 'cSld/' + P + 'spTree/' + P + 'pic'):
                ext = pic.find(P + 'spPr/' + A + 'xfrm/' + A + 'ext')
                if ext is not None and all(int(ext.get(d)) >= .95 * int(size.get(d)) for d in ('cx','cy')):
                    large.append(index)
                    break
    checked_groups = [g for g in groups if all(n in slots for n in g)]
    reviews, coverage = [], []
    changes = [item for g in checked_groups for item in compare_states(g, slots, reviews, coverage)]
    return {
        'slides': len(order), 'hidden': hidden, 'timing_pages': timings,
        'transition_pages': transitions, 'missing_slide_pages': missing,
        'broken_internal_relationships': broken, 'external_counts_by_type': outside,
        'embedded_media_files': sum(x.startswith('ppt/media/') and x.lower().endswith(MEDIA) for x in files),
        'direct_media_reference_pages': sorted(media_refs.values()),
        'compared_state_groups': checked_groups,
        'state_comparison_coverage': coverage,
        'state_number_review': reviews,
        'duplicate_object_id_pages': duplicates, 'missing_animation_targets': dangling,
        'embedded_font_records_with_present_files': fonts,
        'explicit_face_pages': {f: sorted(v) for f, v in sorted(face_pages.items())},
        'full_size_picture_candidates': large,
        'reused_image_page_sets': sorted({tuple(sorted(v)) for v in image_pages.values() if len(v) > 1}),
        'state_number_changes': changes}


def state_group(arg):
    nums = [int(n) for n in arg.split(',')]
    if len(nums) < 2:
        raise argparse.ArgumentTypeError('请用逗号分隔至少两个物理页码')
    return nums


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file')
    parser.add_argument('--states', type=state_group, action='append', default=[])
    args = parser.parse_args()
    try:
        with zipfile.ZipFile(args.file) as data:
            print(json.dumps(inspect(data, args.states), ensure_ascii=False, indent=2))
    except (OSError, zipfile.BadZipFile, ET.ParseError, ValueError, KeyError) as error:
        parser.error(str(error))
