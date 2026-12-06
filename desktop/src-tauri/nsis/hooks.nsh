; PENUM for Windows installer hooks (tauri.conf.json > bundle > windows > nsis > installerHooks).
; Tauri's installer makes the shortcut "PENUM" (PENUM.exe alone opens the start window). These add one shortcut per
; program, each with its own icon and taskbar id (the same ids main.rs gives the programs' windows), so PENUM PM,
; PENUM MEP and PENUM BIM sit in the Start menu, and on the desktop when the last page's box is ticked, like three
; programs; and each file type gets its program's icon. The uninstaller takes them away again.

; Sets a shortcut's taskbar id (Tauri's SetLnkAppUserModelId, with the id given). Uses $0-$5.
!macro PenumLnkId LNK ID
  !insertmacro ComHlpr_CreateInProcInstance ${CLSID_ShellLink} ${IID_IShellLink} r0 ""
  ${If} $0 P<> 0
    ${IUnknown::QueryInterface} $0 '("${IID_IPersistFile}",.r1)'
    ${If} $1 P<> 0
      ${IPersistFile::Load} $1 '("${LNK}", ${STGM_READWRITE})'
      ${IUnknown::QueryInterface} $0 '("${IID_IPropertyStore}",.r2)'
      ${If} $2 P<> 0
        System::Call 'Oleaut32::SysAllocString(w "${ID}") p.r3'
        System::Call '*${SYSSTRUCT_PROPERTYKEY}(${PKEY_AppUserModel_ID})p.r4'
        System::Call '*${SYSSTRUCT_PROPVARIANT}(${VT_BSTR},,&i${NSIS_PTR_SIZE} $3)p.r5'
        ${IPropertyStore::SetValue} $2 '($4,$5)'
        System::Call 'Oleaut32::SysFreeString(p r3)'
        System::Free $4
        System::Free $5
        ${IPropertyStore::Commit} $2 ""
        ${IUnknown::Release} $2 ""
        ${IPersistFile::Save} $1 '("${LNK}",1)'
      ${EndIf}
      ${IUnknown::Release} $1 ""
    ${EndIf}
    ${IUnknown::Release} $0 ""
  ${EndIf}
!macroend

!macro PenumShortcut DIR KEY NAME
  CreateShortcut "${DIR}\${NAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe" "--app ${KEY}" "$INSTDIR\icons\${KEY}.ico" 0
  !insertmacro PenumLnkId "${DIR}\${NAME}.lnk" "${BUNDLEID}.${KEY}"
!macroend

!macro PenumShortcuts DIR
  !insertmacro PenumShortcut "${DIR}" "pm" "PENUM PM"
  !insertmacro PenumShortcut "${DIR}" "mep" "PENUM MEP"
  !insertmacro PenumShortcut "${DIR}" "bim" "PENUM BIM"
!macroend

!macro PenumRemoveShortcut LNK
  ${If} ${FileExists} "${LNK}"
    !insertmacro UnpinShortcut "${LNK}"
    Delete "${LNK}"
  ${EndIf}
!macroend

; the last page's "desktop icons" box makes the three programs' icons, in place of a single "PENUM" icon
!macro NSIS_HOOK_PREFINISHPAGE
  !undef MUI_FINISHPAGE_SHOWREADME_FUNCTION
  !define MUI_FINISHPAGE_SHOWREADME_FUNCTION PenumDesktopShortcuts
  Function PenumDesktopShortcuts
    !insertmacro PenumShortcuts "$DESKTOP"
  FunctionEnd
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ${If} $UpdateMode <> 1
  ${AndIf} $NoShortcutMode <> 1
    !insertmacro PenumShortcuts "$SMPROGRAMS"
    ; no last page when installing silently or passively (the updater): the desktop icons come here
    ${If} $PassiveMode = 1
    ${OrIf} ${Silent}
      !insertmacro PenumShortcuts "$DESKTOP"
      ; and the three stand for Tauri's own "PENUM" desktop icon, as after the last page
      !insertmacro PenumRemoveShortcut "$DESKTOP\${PRODUCTNAME}.lnk"
    ${EndIf}
  ${EndIf}
  WriteRegStr SHCTX "Software\Classes\PENUM.PM.File\DefaultIcon" "" "$INSTDIR\icons\pm.ico,0"
  WriteRegStr SHCTX "Software\Classes\PENUM.MEP.File\DefaultIcon" "" "$INSTDIR\icons\mep.ico,0"
  WriteRegStr SHCTX "Software\Classes\PENUM.BIM.File\DefaultIcon" "" "$INSTDIR\icons\bim.ico,0"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  ${If} $UpdateMode <> 1
    !insertmacro PenumRemoveShortcut "$SMPROGRAMS\PENUM PM.lnk"
    !insertmacro PenumRemoveShortcut "$SMPROGRAMS\PENUM MEP.lnk"
    !insertmacro PenumRemoveShortcut "$SMPROGRAMS\PENUM BIM.lnk"
    !insertmacro PenumRemoveShortcut "$DESKTOP\PENUM PM.lnk"
    !insertmacro PenumRemoveShortcut "$DESKTOP\PENUM MEP.lnk"
    !insertmacro PenumRemoveShortcut "$DESKTOP\PENUM BIM.lnk"
    System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
  ${EndIf}
!macroend
