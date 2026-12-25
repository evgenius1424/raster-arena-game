on run {volumeName}
    tell application "Finder" to tell disk volumeName
        open
        tell container window
            set current view to icon view
            set toolbar visible to false
            set statusbar visible to false
            set bounds to {200, 140, 860, 568}
        end tell
        tell icon view options of container window
            set arrangement to not arranged
            set icon size to 104
            set text size to 13
        end tell
        set background picture of icon view options of container window to file ".background:background.tiff"
        set position of item (volumeName & ".app") to {178, 205}
        set position of item "Applications" to {488, 205}
        close
        open
        update without registering applications
        delay 1
        close
    end tell
end run
