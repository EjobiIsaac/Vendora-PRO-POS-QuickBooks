[Setup]
AppName=Vendora PRO
AppVersion=1.0.0
AppPublisher=Savvy Soft Technologies
DefaultDirName={autopf}\VendoraPRO
DefaultGroupName=Vendora PRO
OutputDir=Output
OutputBaseFilename=VendoraPRO_Setup
Compression=lzma
SolidCompression=yes
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=admin

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "dist\VendoraPRO\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\Vendora PRO"; Filename: "{app}\VendoraPRO.exe"
Name: "{autodesktop}\Vendora PRO"; Filename: "{app}\VendoraPRO.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\VendoraPRO.exe"; Description: "{cm:LaunchProgram,Vendora PRO}"; Flags: nowait postinstall skipifsilent
