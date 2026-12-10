# -*- mode: python ; coding: utf-8 -*-
import os

from PyInstaller.utils.hooks import collect_data_files
from PyInstaller.utils.hooks import collect_submodules

# 以 .spec 所在目录为项目根，不写死某台机器的绝对路径。
ROOT = os.path.dirname(os.path.abspath(SPEC))

datas = []
hiddenimports = ['server', 'version', 'pypinyin']
datas += collect_data_files('zhconv')
datas += collect_data_files('pypinyin')
hiddenimports += collect_submodules('zhconv')
hiddenimports += collect_submodules('pypinyin')


a = Analysis(
    [os.path.join(ROOT, 'app.py')],
    pathex=[ROOT],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='ShiYu',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=[os.path.join(ROOT, 'icons', 'app-yo.ico')],
    version=os.path.join(ROOT, 'version_info.txt'),
)
