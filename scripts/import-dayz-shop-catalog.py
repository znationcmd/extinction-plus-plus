"""Build the shop reference from all four official Central Economy base missions."""
import base64
import gzip
import json
from pathlib import Path
import subprocess
import sys
import xml.etree.ElementTree as ET

root = Path(sys.argv[1]).resolve()
commit = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip()
missions = {'chernarusplus': 'Chernarus', 'enoch': 'Livonia', 'sakhal': 'Sakhal', 'nasdara': 'Nasdara'}
entries = {}
for mission, label in missions.items():
    path = root / ('dayzOffline.' + mission) / 'db' / 'types.xml'
    for node in ET.parse(path).getroot().findall('type'):
        name = node.attrib['name']
        if name not in entries:
            entries[name] = [name, '', [], 0]
        entry = entries[name]
        category = node.find('category')
        if category is not None and not entry[1]:
            entry[1] = category.attrib['name']
        if label not in entry[2]:
            entry[2].append(label)
        entry[3] = max(entry[3], int(node.findtext('nominal', '0')))

data = json.dumps({'commit': commit, 'items': sorted(entries.values())}, separators=(',', ':')).encode()
encoded = base64.b64encode(gzip.compress(data, mtime=0)).decode()
output = Path(__file__).resolve().parents[1] / 'dashboard/lib/dayz-shop-catalog-data.cjs'
output.write_text('module.exports = ' + json.dumps(encoded) + ';\n')
print(f'{len(entries)} classes · {commit}')
