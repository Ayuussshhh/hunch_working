import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { copyFiles, copyText } from "../api/commands";

/** Shows a short message at the bottom of the window. */
export type Notify = (text: string, isError?: boolean) => void;

const files = (count: number) => (count === 1 ? "File" : `${count} files`);

export async function copyFilesWithNotice(paths: string[], notify: Notify) {
  try {
    await copyFiles(paths);
    notify(`${files(paths.length)} copied. Paste into a folder, an email or a chat.`);
  } catch (error) {
    notify(String(error), true);
  }
}

export async function showInFolder(paths: string[], notify: Notify) {
  try {
    await revealItemInDir(paths);
  } catch {
    notify("Could not show it. The file may have been moved or deleted.", true);
  }
}

/** What can be done with one or more files besides opening them. */
export function FileActions({ paths, notify }: { paths: string[]; notify: Notify }) {
  async function copyPaths() {
    try {
      await copyText(paths.join("\r\n"));
      notify(paths.length === 1 ? "Path copied." : `${paths.length} paths copied.`);
    } catch (error) {
      notify(String(error), true);
    }
  }
  return (
    <>
      <button type="button" className="btn-ghost" onClick={() => void copyFilesWithNotice(paths, notify)}>{paths.length === 1 ? "Copy file" : "Copy files"}</button>
      <button type="button" className="btn-ghost" onClick={() => void copyPaths()}>{paths.length === 1 ? "Copy path" : "Copy paths"}</button>
      <button type="button" className="btn-ghost" onClick={() => void showInFolder(paths, notify)}>Show in folder</button>
    </>
  );
}
