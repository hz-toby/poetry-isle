; 诗屿 Windows 安装包（Inno Setup 7）
; 构建：installer\build-installer.ps1
; 产物：dist\installer\ShiYu-v249-win64-setup.exe

#define MyAppName "诗屿"
#define MyAppVersion "2.49.0"
#define MyAppVerName "诗屿 v249"
#define MyAppPublisher "诗屿"
#define MyAppExeName "ShiYu.exe"

[Setup]
AppId={{7E1B8F2A-3C5D-4A6E-9B0F-2D7C1A4E5F60}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppVerName={#MyAppVerName}
AppPublisher={#MyAppPublisher}
AppComments=离线古诗词阅读器
DefaultDirName={localappdata}\Programs\ShiYu
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
DisableDirPage=no
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
UsePreviousAppDir=yes
OutputDir=..\dist\installer
OutputBaseFilename=ShiYu-v249-win64-setup
SetupIconFile=..\icons\app-yo.ico
UninstallDisplayIcon={app}\{#MyAppExeName}
UninstallDisplayName={#MyAppVerName}
WizardStyle=modern
Compression=lzma2/max
SolidCompression=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
CloseApplications=yes
RestartApplications=no
AllowNoIcons=yes
LicenseFile=LICENSE.txt
InfoAfterFile=使用说明.txt
VersionInfoVersion=2.49.0.0
VersionInfoProductVersion=2.49.0.0
VersionInfoCompany={#MyAppPublisher}
VersionInfoDescription={#MyAppVerName} 安装程序
VersionInfoProductName={#MyAppName}
SetupLogging=yes

[Languages]
Name: "chs"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"

[Tasks]
Name: "desktopicon"; Description: "创建桌面快捷方式"; GroupDescription: "附加任务："; Flags: unchecked

[Files]
Source: "..\dist\{#MyAppExeName}"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\static\*"; DestDir: "{app}\static"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\data\poetry.db"; DestDir: "{app}\data"; Flags: ignoreversion
Source: "..\data\enrich.db"; DestDir: "{app}\data"; Flags: ignoreversion
Source: "..\data\imagery.db"; DestDir: "{app}\data"; Flags: ignoreversion
Source: "..\data\pinyin.db"; DestDir: "{app}\data"; Flags: ignoreversion
Source: "..\data\place.db"; DestDir: "{app}\data"; Flags: ignoreversion
Source: "..\data\quote_map.json"; DestDir: "{app}\data"; Flags: ignoreversion
Source: "LICENSE.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "NOTICE.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "使用说明.txt"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"
Name: "{group}\使用说明"; Filename: "{app}\使用说明.txt"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "启动诗屿"; Flags: nowait postinstall skipifsilent

[Code]
procedure MigrateLegacyFavorites();
var
  Src, Dst, DstDir: String;
begin
  Dst := ExpandConstant('{localappdata}\ShiYu\favorites.db');
  if FileExists(Dst) then
    Exit;
  Src := 'C:\诗屿\data\favorites.db';
  if not FileExists(Src) then
    Exit;
  DstDir := ExtractFileDir(Dst);
  if not DirExists(DstDir) then
    ForceDirectories(DstDir);
  CopyFile(Src, Dst, False);
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssPostInstall then
    MigrateLegacyFavorites();
end;
