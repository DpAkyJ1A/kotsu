const LETS_THE_DOWNLOAD_START_MS = 1_000;

export function saveFile(file: File) {
  const address = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = address;
  link.download = file.name;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(address);
  }, LETS_THE_DOWNLOAD_START_MS);
}
