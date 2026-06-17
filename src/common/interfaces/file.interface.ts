export interface FileMetadata {
  filePath: string;
  fileName: string;
}

export interface DownloadLinkData {
  id: string;
  token: string;
  filePath: string;
  fileName: string;
  used: boolean;
}
