#!/usr/bin/env python3
"""Reproducible complete manual-install build. Python 3.10+ and Node 24 required."""
from pathlib import Path
import argparse
import ast
import hashlib
import io
import json
import re
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent / 'vendor'))
from tinycss2 import parse_stylesheet, parse_declaration_list, parse_rule_list

def digest(data):
    return hashlib.sha256(data).hexdigest()

def source_files(root):
    # These are only interpreter caches, not project source exclusions.
    return sorted(p for p in root.rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.suffix != '.pyc')

def css_check(path):
    counts = {'rules': 0, 'declarations': 0, 'at_rules': 0}
    def check_tokens(tokens):
        for token in tokens or []:
            if token.type == 'error':
                raise ValueError(f'CSS parse error: {token.message}')
            check_tokens(getattr(token, 'content', None))
            check_tokens(getattr(token, 'arguments', None))
    def walk(rules):
        for rule in rules:
            if rule.type == 'error':
                raise ValueError(f'CSS rule error: {rule.message}')
            if rule.type == 'qualified-rule':
                counts['rules'] += 1
                check_tokens(rule.prelude)
                for item in parse_declaration_list(rule.content, skip_comments=True, skip_whitespace=True):
                    if item.type == 'error':
                        raise ValueError(f'CSS declaration error: {item.message}')
                    if item.type == 'declaration':
                        counts['declarations'] += 1
                        check_tokens(item.value)
            elif rule.type == 'at-rule':
                counts['at_rules'] += 1
                check_tokens(rule.prelude)
                if rule.content is not None:
                    walk(parse_rule_list(rule.content, skip_comments=True, skip_whitespace=True))
    walk(parse_stylesheet(path.read_text(), skip_comments=True, skip_whitespace=True))
    return counts

def validate(root):
    manifest = json.loads((root / 'module.json').read_text())
    assert manifest['id'] == 'zft-npc-enhancer'
    assert manifest['version'] == '14.0.0-dev.2'
    assert manifest['compatibility'] == {'minimum': '14.371', 'maximum': '14'}
    assert 'verified' not in manifest['compatibility']
    for field in ['esmodules', 'styles']:
        for path in manifest.get(field, []):
            assert (root / path).is_file(), path
    provenance = json.loads((root / 'docs/PROVENANCE.json').read_text())
    for original in provenance['protected_reference_files']:
        assert digest((root / original['path']).read_bytes()) == original['sha256'], original['path']
    json_count = syntax_count = import_count = 0
    for path in source_files(root):
        if path.suffix == '.json':
            json.loads(path.read_text())
            json_count += 1
        if path.suffix == '.py':
            ast.parse(path.read_text())
        if path.suffix == '.mjs':
            result = subprocess.run(['node', '--check', str(path)], text=True, capture_output=True)
            assert result.returncode == 0, result.stderr
            syntax_count += 1
    for path in sorted((root / 'scripts').glob('*.mjs')):
        text = path.read_text()
        for match in re.finditer(r'from\s+["\'](\.[^"\']+)["\']', text):
            assert (path.parent / match.group(1)).is_file(), (path, match.group(1))
            import_count += 1
    version = manifest['version']
    assert f'export const VERSION = "{version}"' in (root / 'scripts/presets.mjs').read_text()
    for path in list((root / 'scripts').glob('*.mjs')) + [root/'styles/main.css']:
        assert '13.0.0-dev.7' not in path.read_text()
    # The approved CSS rule body is unchanged; only version-identification comments changed.
    current_css = (root / 'styles/main.css').read_text()
    old_css = (root / 'reference/v13/styles/main.css').read_text()
    assert re.sub(r'/\*.*?\*/', '', current_css, flags=re.S) == re.sub(r'/\*.*?\*/', '', old_css, flags=re.S)
    return {'protected_files': len(provenance['protected_reference_files']), 'json_files': json_count,
            'javascript_syntax_files': syntax_count, 'runtime_imports': import_count,
            'css': css_check(root / 'styles/main.css'), 'css_rule_body_preserved': True}

def run_tests(root, log):
    paths = [str(p.relative_to(root)) for p in sorted((root / 'tests').glob('*.test.mjs'))]
    result = subprocess.run(['node', '--test', '--test-reporter=tap', *paths], cwd=root, text=True, capture_output=True)
    output = result.stdout + result.stderr
    log.write_text(output)
    if result.returncode:
        raise RuntimeError(f'Tests failed; see {log}\n{output[-6000:]}')
    def count(name):
        match = re.search(rf'^# {name} (\d+)$', output, re.M)
        assert match, f'Missing {name} test summary'
        return int(match.group(1))
    total, passed, failed = count('tests'), count('pass'), count('fail')
    assert total == passed and failed == 0
    return {'tests': total, 'passed': passed, 'failed': failed, 'log': log.name}

def archive(files):
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for path in files:
            name = 'zft-npc-enhancer/' + path.relative_to(ROOT).as_posix()
            info = zipfile.ZipInfo(name, date_time=(2020, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return stream.getvalue()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, default=ROOT.parent / 'dist')
    args = parser.parse_args()
    output = args.output.resolve()
    assert output != ROOT and ROOT not in output.parents, 'Output must be outside source'
    output.mkdir(parents=True, exist_ok=True)
    checks = validate(ROOT)
    source_tests = run_tests(ROOT, output / 'source-tests.tap')
    files = source_files(ROOT)
    binary = archive(files)
    assert binary == archive(files), 'Archive is not deterministic'
    name = 'zft-npc-enhancer-v14.0.0-dev.2.zip'
    destination = output / name
    destination.write_bytes(binary)
    with tempfile.TemporaryDirectory(prefix='zft-npc-v14-') as temp:
        with zipfile.ZipFile(destination) as z:
            assert z.testzip() is None
            assert len(z.namelist()) == len(set(z.namelist())) == len(files)
            assert all(n.startswith('zft-npc-enhancer/') for n in z.namelist())
            z.extractall(temp)
        extracted = Path(temp) / 'zft-npc-enhancer'
        assert validate(extracted) == checks
        for source in files:
            relative = source.relative_to(ROOT)
            assert source.read_bytes() == (extracted / relative).read_bytes(), relative
        extracted_tests = run_tests(extracted, output / 'extracted-tests.tap')
    provenance = json.loads((ROOT / 'docs/PROVENANCE.json').read_text())
    report = {'module': 'zft-npc-enhancer', 'version': '14.0.0-dev.2',
              'channel': 'complete manual-install ZIP', 'base_branch': 'develop-v14',
              'base_commit': provenance['base_commit'], 'build_performed_github_write': False, 'live_verified': False,
              'owner_reported_functionality': 'dev.1 accepted; dev.2 icon visual confirmation pending',
              'node': subprocess.check_output(['node', '--version'], text=True).strip(),
              'archive': name, 'archive_bytes': len(binary), 'archive_files': len(files),
              'archive_sha256': digest(binary), 'deterministic': True, 'crc': 'passed',
              'static_checks': checks, 'source_tests': source_tests, 'extracted_tests': extracted_tests,
              'files': [{'path': p.relative_to(ROOT).as_posix(), 'size': p.stat().st_size,
                         'sha256': digest(p.read_bytes())} for p in files]}
    report_path = output / 'zft-npc-enhancer-v14.0.0-dev.2-build-report.json'
    report_path.write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({key: value for key, value in report.items() if key != 'files'}, indent=2))

if __name__ == '__main__':
    main()
