"""Pack the editable source into both playable entry points and a sharing ZIP."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import re

root = Path(__file__).resolve().parent.parent


def read(path):
    return (root / path).read_text(encoding='utf-8-sig')


html = read('source.html')
html = html.replace('<link rel="stylesheet" href="src/screen.css">',
                    '<style>' + read('src/screen.css') + '</style>')
html = re.sub(r'<script src="([^"]+)"></script>',
              lambda match: '<script>\n' + read(match[1]).replace('</script>', '<\\/script>') + '\n</script>', html)
html = html.replace('<head>', '<head>\n<!-- ' + read('src/THREE-LICENSE.txt') + ' -->')
for name in ['index.html', '星环突围.html']:
    (root / name).write_text(html, encoding='utf-8')
with ZipFile(root / '星环突围-分享版.zip', 'w', compression=ZIP_DEFLATED) as archive:
    archive.write(root / '星环突围.html', arcname='星环突围.html')
print('Built index.html, 星环突围.html and 星环突围-分享版.zip')
