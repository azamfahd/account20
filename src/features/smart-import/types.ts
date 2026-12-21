export type SmartImportGroup = 'reports' | 'import';

export interface SmartImportHubProps {
  storeName: string;
  onImported?: () => void;
  onGoBack?: () => void;
  exportData?: () => void;
  importData?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  isBackupOverdue?: boolean;
  lastBackupDate?: string | null;
  backupAlertInterval?: string;
  updateBackupAlertInterval?: (interval: string) => void;
  showNotification?: (msg: string, type?: 'success' | 'error') => void;
  onOpenSecureExport?: () => void;
  currency?: string;
  formatPrice?: (price: number) => string;
}
