import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const MODES = Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW;

export default class MoveToNewWsExtension extends Extension {
    enable() {
        this._settings = this.getSettings('org.gnome.shell.extensions.move-to-new-ws');

        for (const name of ['move-left', 'move-right']) {
            Main.wm.addKeybinding(
                name,
                this._settings,
                Meta.KeyBindingFlags.NONE,
                MODES,
                () => this._moveWindow(name === 'move-left' ? -1 : 1));
        }
    }

    disable() {
        Main.wm.removeKeybinding('move-left');
        Main.wm.removeKeybinding('move-right');
        this._settings = null;
    }

    _moveWindow(direction) {
        const workspaceManager = global.workspace_manager;
        const window = global.display.focus_window;

        if (!window || window.is_on_all_workspaces())
            return;

        const time = global.get_current_time();
        const currentIndex = workspaceManager.get_active_workspace_index();
        const lastIndex = workspaceManager.get_n_workspaces() - 1;
        const lastWorkspace = workspaceManager.get_workspace_by_index(lastIndex);

        // Reuse the trailing empty workspace if there is one, otherwise create it.
        const newWorkspace =
            lastIndex !== currentIndex && lastWorkspace?.list_windows().length === 0
                ? lastWorkspace
                : workspaceManager.append_new_workspace(false, time);

        // Move it to the slot just left/right of the workspace we are on.
        workspaceManager.reorder_workspace(newWorkspace, currentIndex + direction);
        window.change_workspace(newWorkspace);

        if (this._settings.get_boolean('follow-window'))
            newWorkspace.activate_with_focus(window, time);
    }
}
