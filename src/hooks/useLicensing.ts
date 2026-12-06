import { useState, useEffect, useCallback } from 'react';
import { db } from '../db';
import {
  generateLicenseKey,
  initializeLicensingVault,
  activateLicenseInVault,
  deactivateLicenseInVault,
  clearWorkspaceEntitlement,
  type WorkspaceEntitlement
} from '../utils/licensing';
import {
  submitActivationRequest,
  subscribeToDeviceActivation,
  approveRequestInCloud,
  rejectRequestInCloud,
  deleteRequestFromCloud,
  ActivationRequest
} from '../services/firebase';

export interface LicensingState {
  deviceID: string;
  isActivated: boolean;
  activationDetails: { licenseKey: string; expiresAt: string; activatedAt: string; isCloud?: boolean } | null;
  workspaceEntitlement: WorkspaceEntitlement | null;
  trialDaysLeft: number;
  isInTrial: boolean;
  activationDaysLeft: number | null;
  isLicensingLoading: boolean;
  activationModalOpen: boolean;
  setActivationModalOpen: (open: boolean) => void;
  activationKeyInput: string;
  setActivationKeyInput: (val: string) => void;
  activationError: string;
  setActivationError: (err: string) => void;
  generatorDeviceIDInput: string;
  setGeneratorDeviceIDInput: (val: string) => void;
  generatorDuration: number;
  setGeneratorDuration: (dur: number) => void;
  generatedKeyResult: string;
  setGeneratedKeyResult: (res: string) => void;
  activeDevTab: 'generator' | 'requests';
  setActiveDevTab: (tab: 'generator' | 'requests') => void;
  clientStoreName: string;
  setClientStoreName: (name: string) => void;
  clientPhone: string;
  setClientPhone: (phone: string) => void;
  cloudRequest: ActivationRequest | null;
  isSubmittingRequest: boolean;
  allCloudRequests: ActivationRequest[];
  setAllCloudRequests: React.Dispatch<React.SetStateAction<ActivationRequest[]>>;
  requestDurations: Record<string, number>;
  setRequestDurations: React.Dispatch<React.SetStateAction<Record<string, number>>>;

  // Handlers
  refreshLicensingFromVault: () => Promise<void>;
  handleActivateApp: (keyToUse?: string, isCloud?: boolean) => Promise<void>;
  handleDeactivateApp: (setConfirmAction: any, showNotification: any) => Promise<void>;
  handleDisconnectWorkspaceEntitlement: (showNotification?: any) => Promise<void>;
  handleRequestCloudActivation: (showNotification: any, customDuration?: number, forcedRenewal?: boolean) => Promise<void>;
  handleApproveCloudRequest: (req: ActivationRequest, duration: number, showNotification: any) => Promise<void>;
  handleRejectCloudRequest: (deviceId: string, storeName: string, setRejectingDevice: any, setRejectReasonText: any) => void;
  confirmRejectCloudRequest: (rejectingDevice: any, rejectReasonText: string, setRejectingDevice: any, setRejectReasonText: any, showNotification: any) => Promise<void>;
  handleDeleteCloudRequest: (deviceId: string, setConfirmAction: any, showNotification: any) => Promise<void>;
  handleGenerateLicense: (showNotification: any) => void;
}

export function useLicensing(appSettingsRaw: any[] | undefined): LicensingState {
  const [deviceID, setDeviceID] = useState<string>('');
  const [isActivated, setIsActivated] = useState<boolean>(false);
  const [activationDetails, setActivationDetails] = useState<{ licenseKey: string; expiresAt: string; activatedAt: string; isCloud?: boolean } | null>(null);
  const [workspaceEntitlement, setWorkspaceEntitlement] = useState<WorkspaceEntitlement | null>(null);
  const [trialDaysLeft, setTrialDaysLeft] = useState<number>(7);
  const [isInTrial, setIsInTrial] = useState<boolean>(true);
  const [activationDaysLeft, setActivationDaysLeft] = useState<number | null>(null);
  const [isLicensingLoading, setIsLicensingLoading] = useState<boolean>(true);
  const [activationModalOpen, setActivationModalOpen] = useState<boolean>(false);
  const [activationKeyInput, setActivationKeyInput] = useState<string>('');
  const [activationError, setActivationError] = useState<string>('');

  const [generatorDeviceIDInput, setGeneratorDeviceIDInput] = useState<string>('');
  const [generatorDuration, setGeneratorDuration] = useState<number>(30);
  const [generatedKeyResult, setGeneratedKeyResult] = useState<string>('');
  const [activeDevTab, setActiveDevTab] = useState<'generator' | 'requests'>('requests');

  const [clientStoreName, setClientStoreName] = useState<string>(() => {
    return typeof localStorage !== 'undefined' ? (localStorage.getItem('cache_clientStoreName') || '') : '';
  });
  const [clientPhone, setClientPhone] = useState<string>(() => {
    return typeof localStorage !== 'undefined' ? (localStorage.getItem('cache_clientPhone') || '') : '';
  });
  const [requestedRenewalDuration] = useState<number>(365);
  const [cloudRequest, setCloudRequest] = useState<ActivationRequest | null>(null);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState<boolean>(false);
  const [allCloudRequests, setAllCloudRequests] = useState<ActivationRequest[]>([]);
  const [requestDurations, setRequestDurations] = useState<Record<string, number>>({});

  const refreshLicensingFromVault = useCallback(async () => {
    const vault = await initializeLicensingVault();

    setDeviceID(vault.deviceID);
    setIsActivated(vault.isActivated);
    setActivationDetails(vault.activationDetails);
    setWorkspaceEntitlement(vault.workspaceEntitlement || null);
    setActivationDaysLeft(vault.activationDaysLeft);

    try {
      const devRec = await db.settings.where('key').equals('deviceID').first();
      if (!devRec) {
        await db.settings.add({ key: 'deviceID', value: vault.deviceID });
      } else if (devRec.value !== vault.deviceID) {
        await db.settings.update(devRec.id!, { value: vault.deviceID });
      }

      const instRec = await db.settings.where('key').equals('firstInstallDate').first();
      if (!instRec) {
        await db.settings.add({ key: 'firstInstallDate', value: vault.firstInstallDate });
      }

      const actRec = await db.settings.where('key').equals('activationDetails').first();
      if (vault.activationDetails) {
        if (!actRec) {
          await db.settings.add({ key: 'activationDetails', value: vault.activationDetails });
        } else {
          await db.settings.update(actRec.id!, { value: vault.activationDetails });
        }
      } else if (actRec) {
        await db.settings.delete(actRec.id!);
      }
    } catch (_) {}

    const installDate = new Date(vault.firstInstallDate);
    const now = new Date();
    const trialMs = 7 * 24 * 60 * 60 * 1000;
    const elapsedMs = now.getTime() - installDate.getTime();
    const daysLeft = Math.max(0, Math.ceil((trialMs - elapsedMs) / (1000 * 60 * 60 * 24)));
    setTrialDaysLeft(daysLeft);
    setIsInTrial(elapsedMs < trialMs);

    setIsLicensingLoading(false);
  }, []);

  useEffect(() => {
    if (appSettingsRaw === undefined) return;
    refreshLicensingFromVault();
  }, [appSettingsRaw, refreshLicensingFromVault]);

  useEffect(() => {
    if (!deviceID) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return;
    }

    const unsubscribe = subscribeToDeviceActivation(deviceID, (request) => {
      if (!request) {
        setCloudRequest(null);
        return;
      }

      setCloudRequest(request);

      if (request.status === 'rejected') {
        performSilentDeactivation();
      }

      if (request.status === 'approved' && request.licenseKey) {
        const currentKey = activationDetails?.licenseKey;
        if (currentKey !== request.licenseKey) {
          handleActivateApp(request.licenseKey, true);
        }
      }
    });

    return () => unsubscribe();
  }, [deviceID, activationDetails]);

  const performSilentDeactivation = async () => {
    try {
      deactivateLicenseInVault();
      const existing = await db.settings.where('key').equals('activationDetails').first();
      if (existing && existing.id) {
        await db.settings.delete(existing.id);
      }
      setActivationDetails(null);
      setIsActivated(!!workspaceEntitlement);
      if (!workspaceEntitlement) {
        setActivationDaysLeft(null);
      }
    } catch (err) {
      console.error("Failed to perform silent deactivation:", err);
    }
  };

  const handleActivateApp = async (keyToUse?: string, isCloud: boolean = false) => {
    const key = keyToUse || activationKeyInput;
    if (!key) {
      setActivationError('الرجاء إدخال مفتاح التفعيل');
      return;
    }

    const res = activateLicenseInVault(key, isCloud || !!cloudRequest);
    if (!res.success || !res.details) {
      setActivationError(res.error || 'مفتاح التفعيل غير صحيح أو غير متوافق مع معرف جهازك!');
      return;
    }

    const details = res.details;
    setActivationDetails(details);
    setIsActivated(true);
    setActivationError('');
    setActivationKeyInput('');

    try {
      const existing = await db.settings.where('key').equals('activationDetails').first();
      if (existing && existing.id) {
        await db.settings.update(existing.id, { value: details });
      } else {
        await db.settings.add({ key: 'activationDetails', value: details });
      }
    } catch (_) {}
  };

  const handleDeactivateApp = async (setConfirmAction: any, showNotification: any) => {
    setConfirmAction({
      title: 'إلغاء تفعيل الترخيص',
      message: '⚠️ تنبيه هام: هل أنت متأكد من إلغاء تفعيل هذا الترخيص؟ سيتم إخراجك للنسخة التجريبية ولا يمكنك استخدام الميزات المدفوعة إلا بتفعيل جديد.',
      onConfirm: async () => {
        try {
          deactivateLicenseInVault();
          await clearWorkspaceEntitlement();
          const existing = await db.settings.where('key').equals('activationDetails').first();
          if (existing && existing.id) {
            await db.settings.delete(existing.id);
          }
          setActivationDetails(null);
          setWorkspaceEntitlement(null);
          setIsActivated(false);
          setActivationDaysLeft(null);
          showNotification('تم إلغاء تفعيل الترخيص الحالي بنجاح', 'success');
        } catch (err) {
          console.error("Failed to deactivate license:", err);
          showNotification('حدث خطأ أثناء إلغاء التفعيل', 'error');
        }
        setConfirmAction(null);
      }
    });
  };

  const handleDisconnectWorkspaceEntitlement = async (showNotification?: any) => {
    await clearWorkspaceEntitlement();
    await refreshLicensingFromVault();
    if (showNotification) {
      showNotification('تم فصل الجهاز عن مساحة العمل السحابية بنجاح', 'info');
    }
  };

  const handleRequestCloudActivation = async (showNotification: any, customDuration?: number, forcedRenewal?: boolean) => {
    if (!clientStoreName.trim()) {
      showNotification('يرجى إدخال اسم المتجر أولاً!', 'error');
      return;
    }

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('cache_clientStoreName', clientStoreName);
        localStorage.setItem('cache_clientPhone', clientPhone);
      }
    } catch (e) {
      console.warn("Failed to persist store details locally:", e);
    }

    const durationToUse = customDuration || requestedRenewalDuration || 365;
    const isRenewalReq = forcedRenewal || isActivated || Boolean(cloudRequest);
    const reqType = isRenewalReq ? 'renewal' : 'initial';

    setIsSubmittingRequest(true);
    try {
      await submitActivationRequest(deviceID, clientStoreName, clientPhone, reqType, durationToUse);
      showNotification(
        reqType === 'renewal'
          ? 'تم إرسال طلب تجديد وتمديد الاشتراك إلى المدير بنجاح!'
          : 'تم إرسال طلب التفعيل الرقمي بنجاح وهو قيد المراجعة الآن!',
        'success'
      );
    } catch (e) {
      console.error(e);
      showNotification('حدث خطأ أثناء إرسال الطلب، يرجى التحقق من اتصالك بالإنترنت والتحميل مجدداً', 'error');
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const handleApproveCloudRequest = async (req: ActivationRequest, duration: number, showNotification: any) => {
    try {
      const key = generateLicenseKey(req.deviceId, duration);
      await approveRequestInCloud(req.deviceId, duration, key);
      showNotification(`تمت الموافقة وتوليد الترخيص لـ ${req.storeName} بنجاح!`, 'success');
    } catch (e) {
      console.error(e);
      showNotification('حدث خطأ أثناء الموافقة على الطلب في السحابة', 'error');
    }
  };

  const handleRejectCloudRequest = (deviceId: string, storeName: string, setRejectingDevice: any, setRejectReasonText: any) => {
    setRejectingDevice({ deviceId, storeName });
    setRejectReasonText('انتهت صلاحية الاشتراك والمشغل لم يقم بالتجديد.');
  };

  const confirmRejectCloudRequest = async (rejectingDevice: any, rejectReasonText: string, setRejectingDevice: any, setRejectReasonText: any, showNotification: any) => {
    if (!rejectingDevice) return;
    try {
      await rejectRequestInCloud(rejectingDevice.deviceId, rejectReasonText || 'تم إلغاء تفعيل الترخيص من قبل الإدارة لسبب غير محدد');
      showNotification(`تم تجميد وإلغاء ترخيص ${rejectingDevice.storeName} بنجاح`, 'success');
      setRejectingDevice(null);
      setRejectReasonText('');
    } catch (e) {
      console.error(e);
      showNotification('حدث خطأ أثناء إلغاء الترخيص', 'error');
    }
  };

  const handleDeleteCloudRequest = async (deviceId: string, setConfirmAction: any, showNotification: any) => {
    setConfirmAction({
      title: 'حذف طلب تفعيل من السحابة',
      message: 'هل أنت متأكد من حذف هذا الطلب بالكامل من السحابة؟ لا يمكن التراجع عن هذا الإجراء.',
      onConfirm: async () => {
        try {
          await deleteRequestFromCloud(deviceId);
          showNotification('تم حذف طلب التفعيل من السحابة', 'success');
        } catch (e) {
          console.error(e);
          showNotification('حدث خطأ أثناء حذف الطلب', 'error');
        }
        setConfirmAction(null);
      }
    });
  };

  const handleGenerateLicense = (showNotification: any) => {
    if (!generatorDeviceIDInput) {
      showNotification('الرجاء إدخال معرف جهاز العميل أولاً!', 'error');
      return;
    }
    const key = generateLicenseKey(generatorDeviceIDInput, generatorDuration);
    setGeneratedKeyResult(key);
    showNotification('تم توليد مفتاح التفعيل بنجاح!', 'success');
  };

  return {
    deviceID,
    isActivated,
    activationDetails,
    workspaceEntitlement,
    trialDaysLeft,
    isInTrial,
    activationDaysLeft,
    isLicensingLoading,
    activationModalOpen,
    setActivationModalOpen,
    activationKeyInput,
    setActivationKeyInput,
    activationError,
    setActivationError,
    generatorDeviceIDInput,
    setGeneratorDeviceIDInput,
    generatorDuration,
    setGeneratorDuration,
    generatedKeyResult,
    setGeneratedKeyResult,
    activeDevTab,
    setActiveDevTab,
    clientStoreName,
    setClientStoreName,
    clientPhone,
    setClientPhone,
    cloudRequest,
    isSubmittingRequest,
    allCloudRequests,
    setAllCloudRequests,
    requestDurations,
    setRequestDurations,

    refreshLicensingFromVault,
    handleActivateApp,
    handleDeactivateApp,
    handleDisconnectWorkspaceEntitlement,
    handleRequestCloudActivation,
    handleApproveCloudRequest,
    handleRejectCloudRequest,
    confirmRejectCloudRequest,
    handleDeleteCloudRequest,
    handleGenerateLicense
  };
}
