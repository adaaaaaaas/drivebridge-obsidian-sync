const { Modal, Notice, Platform = {}, Plugin, PluginSettingTab, Setting, TFile, requestUrl, getLanguage } = require("obsidian");

function isJapanese() {
  try {
    return typeof getLanguage === "function" && /^ja(?:[-_]|$)/i.test(String(getLanguage()));
  } catch (_) {
    return false;
  }
}

function ui(en, ja) {
  return isJapanese() ? ja : en;
}

// Translate known display labels only; keep paths, API details and machine-readable codes intact.
function displayText(value) {
  const text = String(value || "");
  if (!isJapanese()) return text;
  const labels = {
    "DriveBridge failed.": "DriveBridge の同期が停止しました。",
    "Preview only. No files changed.": "プレビューのみ。ファイルは変更していません。",
    "Planned real sync.": "実同期の予定。",
    "Scanning local vault and Google Drive...": "端末の Vault と Google Drive を確認中...",
    "Preview complete.": "プレビューが完了しました。",
    "Sync complete.": "同期が完了しました。",
    "Error details:": "エラーの詳細:",
    "First planned changes:": "主な変更予定:"
  };
  const prefixes = {
    "DriveBridge version:": "DriveBridge バージョン:", "Logged at:": "記録時刻:", "Stopped at:": "停止時刻:",
    "Completed at:": "完了時刻:", "Planned at:": "計画時刻:", "Elapsed:": "経過時間:",
    "Mode:": "モード:", "Conflict handling:": "競合の処理:", "Protect modify threshold:": "変更保護のしきい値:",
    "Upload:": "アップロード:", "Download:": "ダウンロード:", "Move remote:": "Drive側の移動:",
    "Conflicts:": "競合:", "Adopt unchanged:": "変更なし:", "Delete local:": "端末から削除:",
    "Delete remote:": "Driveから削除:", "Skipped:": "スキップ:", "Errors:": "エラー:",
    "Uploaded:": "アップロード済み:", "Downloaded:": "ダウンロード済み:", "Deleted local:": "端末から削除済み:",
    "Deleted remote:": "Driveから削除済み:", "Time:": "時刻:", "Code:": "コード:", "Error:": "エラー:",
    "Next step:": "対処:", "Assessment:": "判定:", "Overall:": "全体:", "Files:": "ファイル:",
    "Phase:": "段階:", "Work attempted:": "処理したデータ量:", "Moved remote:": "Driveで移動済み:",
    "Queued for review:": "確認待ち:", "Adopted:": "同期済みとして採用:", "Changed-during-sync skips:": "同期中の変更によるスキップ:",
    "Safety skips:": "安全のためのスキップ:", "Drive API requests:": "Drive API リクエスト:",
    "Reserved-ID batch requests:": "ID予約の一括リクエスト:", "Recovery-only lookups:": "復旧専用の照会:",
    "Duplicate guard preflight parents:": "重複保護の事前確認フォルダ:", "Duplicate guard postflight parents:": "重複保護の事後確認フォルダ:",
    "Duplicate creates self-healed:": "自動解消した重複作成:", "Remote snapshot writes:": "リモート同期記録の書き込み:",
    "Remote snapshot writes skipped:": "省略したリモート同期記録の書き込み:", "Remote snapshot conflict merges:": "リモート同期記録の競合統合:",
    "Remote metadata batch requests:": "リモートメタデータの一括照会:", "Drive Changes pages:": "Drive 差分ページ:",
    "Local full scans:": "端末の全件スキャン:", "Local dirty scans:": "端末の差分スキャン:",
    "Local hash cache hits:": "端末ハッシュのキャッシュ利用:", "Local snapshot writes:": "端末同期記録の書き込み:",
    "Local snapshot writes skipped:": "省略した端末同期記録の書き込み:", "Remote state cache writes:": "リモート状態キャッシュの書き込み:",
    "Remote state cache writes skipped:": "省略したリモート状態キャッシュの書き込み:"
  };
  return text.split("\n").map((line) => {
    const match = line.match(/^(\s*)(.*)$/);
    const body = match[2];
    if (Object.prototype.hasOwnProperty.call(labels, body)) return match[1] + labels[body];
    if (/^Failed after /.test(body)) return match[1] + body.replace(/^Failed after (.+)s$/, "$1秒後に失敗");
    if (/^Also saved in /.test(body)) return match[1] + "詳細は同期ログと DriveBridge 設定にも保存されています。";
    for (const [prefix, translation] of Object.entries(prefixes)) {
      if (body.startsWith(prefix)) return match[1] + translation + body.slice(prefix.length);
    }
    return line;
  }).join("\n");
}

const DEFAULT_EXCLUDED_PATTERNS = [
  ".obsidian/**",
  ".trash/**",
  ".DS_Store",
  "**/.DS_Store",
  "Thumbs.db",
  "**/Thumbs.db",
  "desktop.ini",
  "**/desktop.ini",
  "*.tmp",
  "**/*.tmp",
  "*.temp",
  "**/*.temp",
  "*.conflict-*",
  "**/*.conflict-*",
  "*.drivebridge-partial",
  "**/*.drivebridge-partial",
  "*.drivebridge-replace-*",
  "**/*.drivebridge-replace-*"
];
const DEFAULT_SETTINGS = {
  clientId: "",
  clientSecret: "",
  rootFolderName: "Obsidian Vault",
  rootFolderId: "",
  syncMode: "bidirectional",
  dryRunDefault: true,
  safeInitialSync: true,
  allowFirstRealSync: false,
  syncDeletes: false,
  conflictAction: "manualReview",
  protectModifyPercentage: 40,
  obsidianSyncMode: "off",
  autoSyncOnStartup: false,
  autoSyncIntervalMinutes: 0,
  maxFileSizeMb: 50,
  mobileLightweightMode: true,
  driveChangesEnabled: true,
  driveChangesPageToken: "",
  duplicateGuardMode: "auto",
  excludedFolders: "",
  excludedPatterns: DEFAULT_EXCLUDED_PATTERNS.join("\n"),
  accessToken: "",
  refreshToken: "",
  tokenExpiresAt: 0,
  deviceCode: "",
  userCode: "",
  verificationUrl: "",
  authStartedAt: 0,
  lastSyncSummary: "",
  lastPlanSummary: "",
  lastRecoverySummary: "",
  recoveryPreviewRunId: "",
  recoveryPreviewSafe: false,
  recoveryPlanPreviewRunId: "",
  recoveryPlanPreviewAt: 0,
  recoveryPlanPreviewSafe: false,
  lastSyncAt: 0,
  lastLocalFullScanAt: 0,
  lastRemoteSnapshotAt: 0,
  remoteSnapshotProtocolVersion: 0,
  lastSyncHadErrors: false,
  duplicateGuardRootChanged: false,
  duplicateGuardAfterRebuild: false,
  duplicateGuardFolderPaths: "",
  lastSyncStatus: "idle",
  manualReviewMigrationDone: false,
  lastPreviewDigest: "",
  approvedFirstSyncDigest: "",
  allowLargeDeleteOnce: false,
  approvedDeletePlanDigest: "",
  deviceId: ""
};

const DRIVE_API = "https://www.googleapis.com/drive/v3";
const DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3";
const OAUTH_DEVICE_CODE = "https://oauth2.googleapis.com/device/code";
const OAUTH_TOKEN = "https://oauth2.googleapis.com/token";
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const SNAPSHOT_FILE = "snapshot.json";
const JOURNAL_FILE = "sync-journal.json";
const OPERATION_JOURNAL_FILE = "operation-journal.json";
const OPERATION_JOURNAL_BACKUP_FILE = "operation-journal.previous.json";
const REMOTE_SNAPSHOT_FILE = "remote_snapshot.json";
const REVIEW_QUEUE_FILE = "review-queue.json";
const SNAPSHOT_BACKUP_FILE = "snapshot.previous.json";
const REVIEW_QUEUE_BACKUP_FILE = "review-queue.previous.json";
const REPAIR_PLAN_FILE = "repair-plan.json";
const DIRTY_QUEUE_FILE = "dirty-paths.json";
const SYNC_DETAIL_FILE = "sync-details.jsonl";
const REMOTE_STATE_CACHE_FILE = "remote-state-cache.json";
const REMOTE_STATE_CACHE_BACKUP_FILE = "remote-state-cache.previous.json";
const RUNTIME_EPOCH_KEY = "__drivebridgeRuntimeEpoch";
const REMOTE_DELETE_TOMBSTONE_RETENTION_MS = 20 * 24 * 60 * 60 * 1000;
const REMOTE_DELETE_CLOCK_SKEW_MS = 5 * 60 * 1000;
const MAX_RETRY_ATTEMPTS = 4;
const DRIVE_ID_BATCH_SIZE = 1000;
const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);
const LOCAL_HASH_MAX_BYTES = 10 * 1024 * 1024;
const LARGE_BINARY_CONFLICT_BYTES = 10 * 1024 * 1024;
const BULK_TIMESTAMP_SLOT_MS = 60 * 1000;
const BULK_TIMESTAMP_MIN_FILES = 30;
const ATOMIC_VERIFY_RETRY_DELAYS_MS = [0, 50, 200, 750, 2000];
const RESUMABLE_UPLOAD_THRESHOLD_BYTES = 5 * 1024 * 1024;
const TRANSFER_CHUNK_BYTES = 1024 * 1024;
const MOBILE_TRANSFER_CHUNK_BYTES = 2 * 1024 * 1024;
const DOWNLOAD_CHUNK_BYTES = 4 * 1024 * 1024;
const MOBILE_DOWNLOAD_CHUNK_BYTES = 8 * 1024 * 1024;
const MOBILE_BATCH_FILE_LIMIT = 25;
const DESKTOP_BATCH_FILE_LIMIT = 100;
const MOBILE_BATCH_BYTE_LIMIT = 10 * 1024 * 1024;
const DESKTOP_BATCH_BYTE_LIMIT = 50 * 1024 * 1024;
const SYNC_DETAIL_MEMORY_LIMIT = 20;
const PROGRESS_THROTTLE_MS = 500;
const STARTUP_SYNC_DELAY_MS = 25000;
const REMOTE_INFO_CACHE_TTL_MS = 5000;
const DRIVE_CHANGE_PAGE_SIZE = 1000;
const LOCAL_FULL_AUDIT_INTERVAL_MS = 24 * 60 * 60 * 1000;
const HASHED_LOCAL_EXTENSIONS = new Set([".md", ".txt", ".json", ".css", ".js", ".canvas"]);
const LARGE_BINARY_EXTENSIONS = new Set([".pdf", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".heic", ".mp4", ".mov", ".zip"]);
const OBSIDIAN_SAFE_ALLOW_PATTERNS = [
  ".obsidian/appearance.json",
  ".obsidian/core-plugins.json",
  ".obsidian/community-plugins.json",
  ".obsidian/hotkeys.json",
  ".obsidian/snippets/**",
  ".obsidian/themes/**",
  ".obsidian/plugins/*/manifest.json",
  ".obsidian/plugins/*/main.js",
  ".obsidian/plugins/*/styles.css"
];
const OBSIDIAN_ALWAYS_EXCLUDE_PATTERNS = [
  ".DS_Store",
  "**/.DS_Store",
  "Thumbs.db",
  "**/Thumbs.db",
  "desktop.ini",
  "**/desktop.ini",
  "*.tmp",
  "**/*.tmp",
  "*.temp",
  "**/*.temp",
  "*.conflict-*",
  "**/*.conflict-*",
  "*.drivebridge-partial",
  "**/*.drivebridge-partial",
  "*.drivebridge-replace-*",
  "**/*.drivebridge-replace-*",
  ".obsidian/workspace.json",
  ".obsidian/workspace-mobile.json",
  ".obsidian/plugins/*/data.json"
];

module.exports = class DriveBridgePlugin extends Plugin {
  async onload() {
    const runtimeHost = typeof globalThis !== "undefined" ? globalThis : window;
    runtimeHost[RUNTIME_EPOCH_KEY] = `${Date.now()}-${randomId(8)}`;
    this.runtimeEpoch = runtimeHost[RUNTIME_EPOCH_KEY];
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    if (!this.settings.deviceId) {
      this.settings.deviceId = `device-${randomId(16)}`;
      await this.saveData(this.settings);
    }
    if (!this.settings.manualReviewMigrationDone) {
      this.settings.conflictAction = "manualReview";
      this.settings.manualReviewMigrationDone = true;
      await this.saveData(this.settings);
    }
    this.syncing = false;
    this.activeOperation = "";
    this.remoteIndexRepairPending = false;
    this.folderCache = new Map();
    this.progressModal = null;
    this.progressCloseTimer = null;
    this.currentSyncProgress = "";
    this.syncUiQuiet = false;
    this.skipChangedFilesDuringSync = false;
    this.operationJournalCache = null;
    this.operationJournalDirty = false;
    this.operationJournalDirtyCount = 0;
    this.operationJournalLastFlushAt = 0;
    this.remoteChildCache = new Map();
    this.remoteInfoCache = new Map();
    this.localHashCache = new Map();
    this.localDirtyPaths = new Map();
    this.localDirtyGeneration = 0;
    this.localDirtyTrusted = false;
    this.dirtyQueueSaveTimer = null;
    this.syncPausedForBackground = false;
    this.lastProgressRenderAt = 0;
    this.pendingProgress = null;
    this.progressThrottleTimer = null;
    this.reviewCount = 0;
    this.statusBarItem = this.addStatusBarItem();
    this.statusBarItem.addClass("drivebridge-sync-status");
    this.clearSyncStatus();
    this.addSettingTab(new DriveBridgeSettingTab(this.app, this));
    this.addCommand({
      id: "drivebridge-preview-sync",
      name: ui("Preview Google Drive sync", "Google Drive 同期をプレビュー"),
      callback: () => this.previewSync()
    });
    this.addCommand({
      id: "drivebridge-sync-now",
      name: ui("Sync vault with Google Drive", "Vault を Google Drive と同期"),
      callback: () => this.syncNow({ dryRun: false })
    });
    this.addCommand({
      id: "drivebridge-compact-sync",
      name: ui("Run compact sync", "コンパクト同期を実行"),
      callback: () => this.syncNow({
        dryRun: this.settings.dryRunDefault,
        quiet: true
      })
    });
    this.addCommand({
      id: "drivebridge-rebuild-remote-snapshot",
      name: ui("Repair remote index (not a normal sync)", "リモート索引を修復（通常の同期ではありません）"),
      callback: () => this.rebuildRemoteSnapshotFromDrive()
    });
    this.addCommand({
      id: "drivebridge-review-conflicts",
      name: ui("Review sync conflicts", "同期の競合を確認"),
      callback: () => runUiAction(() => this.openConflictReview())
    });
    this.addRibbonIcon("refresh-cw", "Preview Google Drive sync", () => this.previewSync());
    this.addRibbonIcon("list-checks", "Review DriveBridge conflicts", () => runUiAction(() => this.openConflictReview()));
    try {
      const reviewQueue = await this.loadReviewQueue();
      this.reviewCount = reviewQueue.items.length;
    } catch (err) {
      console.error("[drivebridge-obsidian-sync] failed to load review queue", err);
      new Notice(`DriveBridge review queue error: ${err.message}`, 10000);
    }
    await this.loadDirtyQueue();
    this.registerLocalDirtyEvents();
    this.registerMobileLifecycleEvents();
    this.clearSyncStatus();
    if (this.settings.autoSyncOnStartup) {
      this.app.workspace.onLayoutReady(() => {
        window.setTimeout(() => {
          if (this.isCurrentRuntime() && !this.isAppBackgrounded()) {
            this.syncNow({ dryRun: this.settings.dryRunDefault, quiet: true });
          }
        }, this.isMobileRuntime() ? STARTUP_SYNC_DELAY_MS : 1000);
      });
    }
    if (this.settings.autoSyncIntervalMinutes > 0) {
      this.registerInterval(window.setInterval(
        () => {
          if (this.isCurrentRuntime() && !this.isAppBackgrounded()) {
            this.syncNow({ dryRun: this.settings.dryRunDefault, quiet: true });
          }
        },
        this.settings.autoSyncIntervalMinutes * 60 * 1000
      ));
    }
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  async loadDirtyQueue() {
    try {
      const saved = await this.readPluginDataJson(DIRTY_QUEUE_FILE);
      for (const item of saved && Array.isArray(saved.paths) ? saved.paths : []) {
        if (Array.isArray(item) && item[0]) {
          this.localDirtyPaths.set(item[0], Number(item[1] || 0));
          this.localDirtyGeneration = Math.max(this.localDirtyGeneration, Number(item[1] || 0));
        }
      }
    } catch (err) {
      console.warn("[drivebridge-obsidian-sync] dirty path queue could not be loaded; next sync will full-scan", err);
      this.localDirtyPaths = new Map();
    }
    this.localDirtyTrusted = false;
  }

  registerLocalDirtyEvents() {
    if (!this.app || !this.app.vault || typeof this.app.vault.on !== "function" || typeof this.registerEvent !== "function") {
      return;
    }
    const markFile = (file) => {
      if (file instanceof TFile) {
        this.markLocalDirty(file.path);
      } else if (file && file.path) {
        this.localDirtyTrusted = false;
      }
    };
    this.registerEvent(this.app.vault.on("create", markFile));
    this.registerEvent(this.app.vault.on("modify", markFile));
    this.registerEvent(this.app.vault.on("delete", markFile));
    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => {
      if (file instanceof TFile) {
        if (oldPath) this.markLocalDirty(oldPath);
        this.markLocalDirty(file.path);
      } else if (file && file.path) {
        this.localDirtyTrusted = false;
      }
    }));
  }

  registerMobileLifecycleEvents() {
    if (typeof document === "undefined" || typeof this.registerDomEvent !== "function") {
      return;
    }
    this.registerDomEvent(document, "visibilitychange", () => {
      this.syncPausedForBackground = this.isAppBackgrounded();
      if (!this.syncPausedForBackground && this.syncing) {
        this.updateSyncProgress({ phase: "Sync", message: "Obsidian returned to the foreground. Resuming..." });
      }
    });
  }

  markLocalDirty(path) {
    if (isExternalFilePath(path)) return;
    const normalized = normalizeVaultFolderPath(path);
    if (!normalized || this.isExcluded(normalized)) {
      return;
    }
    this.localDirtyPaths = this.localDirtyPaths || new Map();
    this.localDirtyGeneration = Number(this.localDirtyGeneration || 0) + 1;
    this.localDirtyPaths.set(normalized, this.localDirtyGeneration);
    this.scheduleDirtyQueueFlush();
  }

  markPlanEntryDirty(entry) {
    if (!entry) return;
    if (entry.path) this.markLocalDirty(entry.path);
    if (entry.fromPath) this.markLocalDirty(entry.fromPath);
  }

  scheduleDirtyQueueFlush() {
    if (this.dirtyQueueSaveTimer) {
      return;
    }
    this.dirtyQueueSaveTimer = window.setTimeout(() => {
      this.dirtyQueueSaveTimer = null;
      this.flushDirtyQueue().catch((err) => console.warn("[drivebridge-obsidian-sync] dirty queue save failed", err));
    }, 1000);
  }

  async flushDirtyQueue() {
    if (!this.localDirtyPaths || !this.app || !this.app.vault) {
      return;
    }
    await this.writePluginDataFile(DIRTY_QUEUE_FILE, JSON.stringify({
      version: 1,
      generation: this.localDirtyGeneration,
      paths: Array.from(this.localDirtyPaths.entries())
    }));
  }

  async commitLocalDirtyScan(context) {
    const scanned = context && context.localDirtyVersionsScanned || {};
    for (const [path, version] of Object.entries(scanned)) {
      if (this.localDirtyPaths.get(path) === version) {
        this.localDirtyPaths.delete(path);
      }
    }
    if (context && context.localScanWasFull) {
      this.settings.lastLocalFullScanAt = Date.now();
    }
    this.localDirtyTrusted = true;
  }

  async startDeviceAuth() {
    this.requireClientId();
    const body = new URLSearchParams({
      client_id: this.settings.clientId,
      scope: DRIVE_SCOPE
    });
    const data = await parseJsonResponse(await customFetch(OAUTH_DEVICE_CODE, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body
    }));
    this.settings.deviceCode = data.device_code;
    this.settings.userCode = data.user_code;
    this.settings.verificationUrl = data.verification_url || data.verification_uri;
    this.settings.authStartedAt = Date.now();
    await this.saveSettings();
    new Notice(`Open ${this.settings.verificationUrl} and enter ${this.settings.userCode}`);
  }

  async finishDeviceAuth() {
    this.requireClientId();
    if (!this.settings.deviceCode) {
      throw new Error("Start authorization first.");
    }
    const body = new URLSearchParams({
      client_id: this.settings.clientId,
      device_code: this.settings.deviceCode,
      grant_type: "urn:ietf:params:oauth:grant-type:device_code"
    });
    if (this.settings.clientSecret) {
      body.set("client_secret", this.settings.clientSecret);
    }
    const data = await parseJsonResponse(await customFetch(OAUTH_TOKEN, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body
    }));
    this.settings.accessToken = data.access_token;
    this.settings.refreshToken = data.refresh_token || this.settings.refreshToken;
    this.settings.tokenExpiresAt = Date.now() + Math.max(0, (data.expires_in || 3600) - 60) * 1000;
    this.settings.deviceCode = "";
    this.settings.userCode = "";
    this.settings.verificationUrl = "";
    await this.saveSettings();
    new Notice("Google Drive authorization complete.");
  }

  async previewSync() {
    await this.syncNow({ dryRun: true });
  }

  async syncNow(options = {}) {
    const dryRun = options.dryRun !== undefined ? options.dryRun : this.settings.dryRunDefault;
    const quiet = Boolean(options.quiet);
    const recoveryResume = Boolean(options.recoveryResume);
    const reviewDeletesOnly = Boolean(options.reviewDeletesOnly);
    if (this.syncing) {
      if (!quiet) {
        new Notice(ui("DriveBridge sync is already running.", "DriveBridge の同期はすでに実行中です。"));
      }
      return;
    }
    this.syncing = true;
    this.activeOperation = "sync";
    this.syncUiQuiet = quiet;
    this.skipChangedFilesDuringSync = true;
    this.folderCache = new Map();
    this.remoteChildCache = new Map();
    this.remoteInfoCache = new Map();
    this.localHashCache = new Map();
    this.syncMetrics = {
      driveRequests: 0,
      idReservationRequests: 0,
      recoveryLookups: 0,
      duplicateGuardPreflightParents: 0,
      duplicateGuardPostflightParents: 0,
      duplicateGuardSelfHealed: 0,
      remoteSnapshotWrites: 0,
      remoteSnapshotWriteSkipped: 0,
      remoteSnapshotConflictMerges: 0,
      remoteMetadataBatchRequests: 0,
      driveChangesPages: 0,
      localFullScans: 0,
      localDirtyScans: 0,
      localHashCacheHits: 0,
      localSnapshotWrites: 0,
      localSnapshotWriteSkipped: 0,
      remoteStateCacheWrites: 0,
      remoteStateCacheWriteSkipped: 0
    };
    const started = Date.now();
    this.overallProgressContext = {
      startedAt: started,
      completedItems: 0,
      totalItems: 0,
      totalBytes: 0
    };
    try {
      await this.resetSyncDetailLog();
      const recovery = await this.checkInterruptedSync();
      if (recovery.interrupted && !dryRun && !recoveryResume) {
        const message = this.formatInterruptedSyncMessage(recovery);
        this.settings.lastRecoverySummary = message;
        this.settings.lastSyncSummary = message;
        await this.saveSettings();
        new Notice(message, 12000);
        return;
      }
      if (recoveryResume) {
        this.assertRecoveryResumeAllowed(recovery);
      }
      this.updateSyncProgress({
        phase: dryRun ? "Preview" : "Sync",
        message: "Scanning local vault and Google Drive..."
      });
      if (!quiet) {
        new Notice(dryRun ? ui("DriveBridge preview started.", "DriveBridge のプレビューを開始しました。") : ui("DriveBridge sync started. Avoid editing notes until it completes.", "DriveBridge の同期を開始しました。完了までノートの編集をお控えください。"));
      }
      let context = await this.buildSyncContext();
      if (recoveryResume) {
        await this.reconcileRecoveryContext(recovery, context);
      }
      let plan = await this.buildSyncPlan(context);
      context.planDigest = planDigest(plan, context);
      context.newUploadParentPathCounts = this.newUploadParentPathCounts(plan, context);
      const summary = this.formatPlanSummary(plan, dryRun, Date.now() - started);
      this.settings.lastPlanSummary = summary;
      if (dryRun && this.recoveryPreviewIsCurrent(recovery)) {
        const unsafeResumeActions = this.unsafeResumePlanEntries(plan);
        const deferredCounts = this.resumeDeferredActionCounts(unsafeResumeActions);
        this.settings.recoveryPlanPreviewRunId = recovery.runId;
        this.settings.recoveryPlanPreviewAt = Date.now();
        this.settings.recoveryPlanPreviewSafe = true;
        this.settings.lastRecoverySummary = withDisplayLogTime([
          "Normal Preview completed after recovery preview.",
          unsafeResumeActions.length
            ? `Resume safe operations is available. It will defer ${deferredCounts.deletes} delete action(s) and ${deferredCounts.conflicts} automatic conflict action(s), then run only safe operations. After recovery completes, run Normal Preview again to review the deferred actions.`
            : "Resume safe operations is now available."
        ].join("\n"));
      }

      if (dryRun) {
        await this.reconcileReviewQueue(plan, this.reviewItemsForPlan(plan, context));
        this.settings.lastPreviewDigest = context.planDigest;
        this.settings.lastSyncSummary = summary;
        await this.saveSettings();
        if (!quiet) {
          new Notice(ui("DriveBridge preview complete.", "DriveBridge のプレビューが完了しました。"));
        }
        this.updateSyncProgress({
          phase: "Preview",
          current: plan.entries.length,
          total: plan.entries.length,
          unit: "items",
          message: "Preview complete.",
          complete: true
        });
        if (!quiet) {
          this.scheduleProgressModalClose(1800);
        }
        this.clearSyncStatus();
        return;
      }

      let deferredResumeActions = recoveryResume ? this.unsafeResumePlanEntries(plan) : [];
      let executionPlan = recoveryResume ? this.safeResumePlan(plan) : plan;
      try {
        this.assertRealSyncAllowed(context, executionPlan);
        if (reviewDeletesOnly) {
          new Notice(ui("There is no longer a large-delete plan to review. No sync was performed.", "現在、大量削除の確認が必要な計画はありません。同期は実行していません。"), 10000);
          return;
        }
      } catch (err) {
        if (!err.largeDeleteEntries || quiet || recoveryResume) throw err;
        if (this.progressModal) this.progressModal.close();
        const approved = await this.confirmLargeDelete(err.largeDeleteEntries, executionPlan, err.guardReason);
        if (!approved) {
          new Notice(ui("DriveBridge sync cancelled. No planned changes were applied.", "DriveBridge の同期をキャンセルしました。予定された変更は実行していません。"));
          return;
        }
        const approvedDigest = context.planDigest;
        this.updateSyncProgress({ phase: "Sync", message: "Checking the approved plan again..." });
        context = await this.buildSyncContext();
        plan = await this.buildSyncPlan(context);
        context.planDigest = planDigest(plan, context);
        context.newUploadParentPathCounts = this.newUploadParentPathCounts(plan, context);
        if (context.planDigest !== approvedDigest) {
          const changed = new Error("The sync plan changed during approval. No changes were applied. Run sync again to review the new plan.");
          changed.code = "DRIVEBRIDGE_DELETE_PLAN_CHANGED";
          throw changed;
        }
        executionPlan = plan;
        this.assertRealSyncAllowed(context, executionPlan, approvedDigest);
      }
      if (recoveryResume) {
        this.assertResumePlanSafe(executionPlan);
      }
      await this.writeJournal({ startedAt: new Date().toISOString(), dryRun, plan: executionPlan });
      const hasOperationWork = recoveryResume || executionPlan.entries.some((entry) => this.shouldJournalOperation(entry));
      const runId = hasOperationWork
        ? (recoveryResume && recovery.runId
          ? recovery.runId
          : `${formatTimestamp(new Date(started))}-${randomId(6)}`)
        : "";
      if (hasOperationWork) {
        await this.prepareOperationJournal(runId, executionPlan, context, recoveryResume ? recovery.journal : null);
      }
      const resumeDonePaths = recoveryResume ? this.recoveryDonePaths(recovery) : new Set();
      const executed = await this.executePlan(context, executionPlan, runId, { skipDonePaths: resumeDonePaths });
      if (deferredResumeActions.length) {
        for (const entry of deferredResumeActions) {
          this.markPlanEntryDirty(entry);
          executed.skippedSafeCount = Number(executed.skippedSafeCount || 0) + 1;
          await this.pushBoundedSyncDetail(executed.skippedSafe, "skippedSafe", this.skipRecord(
            entry,
            new Error(`${entry.action} was deferred by Recovery safe resume. Run Normal Preview after recovery completes.`)
          ));
        }
        executed.detailsTruncated = executed.detailsTruncated ||
          executed.skippedSafeCount > executed.skippedSafe.length;
      }
      if (hasOperationWork) {
        await this.markOperationJournalCommitPending(runId, executed);
      }
      if (!dryRun) {
        const remoteSnapshotResult = await this.saveRemoteSnapshot(
          context.rootFolderId,
          context.remoteBase || context.remote,
          context.remoteDeleted,
          Object.assign({}, context.recoveredRemoteDeleted || {}, executed.remoteDeleted),
          Object.assign({}, context.recoveredRemoteMutations || {}, executed.remoteMutations, executed.remoteSnapshotUpdates),
          {
            runId,
            expectedSnapshotFileId: context.remoteSnapshotFileId || "",
            expectedSnapshotModifiedTime: context.remoteSnapshotModifiedTime || "",
            mergeBaseFiles: context.remoteSnapshotMergeBase || {},
            forceWrite: Boolean(context.remoteSnapshotMissing || context.remoteChangesApplied)
          }
        );
        if (hasOperationWork) {
          await this.updateOperationJournalSnapshotCommit(runId, remoteSnapshotResult);
        }
        if (jsonValuesEqual(context.snapshot, executed.nextSnapshot)) {
          this.syncMetrics.localSnapshotWriteSkipped++;
        } else {
          await this.saveSnapshot(executed.nextSnapshot);
          this.syncMetrics.localSnapshotWrites++;
        }
        if (this.shouldSaveRemoteStateCache(context, remoteSnapshotResult)) {
          await this.saveRemoteStateCache(
            context.rootFolderId,
            remoteSnapshotResult,
            context.remoteFolders || {},
            Boolean(context.remoteFolderIndexComplete)
          );
          this.syncMetrics.remoteStateCacheWrites++;
        } else {
          this.syncMetrics.remoteStateCacheWriteSkipped++;
        }
        await this.reconcileReviewQueue(plan, executed.reviewItems);
        if (context.remoteChangesNextPageToken) {
          this.settings.driveChangesPageToken = context.remoteChangesNextPageToken;
        }
        await this.commitLocalDirtyScan(context);
      }
      executed.performance = Object.assign({}, this.syncMetrics);
      await this.writeJournal({
        startedAt: new Date(started).toISOString(),
        finishedAt: new Date().toISOString(),
        dryRun,
        stats: executed.stats,
        errors: executed.errors,
        skippedChanged: executed.skippedChanged,
        skippedSafe: executed.skippedSafe,
        performance: executed.performance
      });
      if (hasOperationWork) {
        await this.markOperationJournalComplete(runId, executed);
      }
      this.settings.allowFirstRealSync = false;
      this.settings.approvedFirstSyncDigest = "";
      this.settings.allowLargeDeleteOnce = false;
      this.settings.approvedDeletePlanDigest = "";
      this.settings.lastSyncAt = Date.now();
      const incomplete = executed.errors.length > 0 ||
        executed.skippedChanged.length > 0 ||
        executed.skippedSafe.length > 0 ||
        executed.reviewItems.length > 0;
      this.settings.lastSyncHadErrors = incomplete;
      this.settings.lastSyncStatus = executed.errors.length
        ? "completed_with_errors"
        : incomplete ? "completed_incomplete" : "completed";
      if (!incomplete) {
        this.settings.duplicateGuardRootChanged = false;
        this.settings.duplicateGuardAfterRebuild = false;
      }
      this.settings.lastSyncSummary = this.formatExecutionSummary(executed, Date.now() - started);
      this.settings.lastRecoverySummary = "";
      await this.saveSettings();
      if (executed.errors.length) {
        const onlyNetworkErrors = executed.errorCount > 0 &&
          executed.networkErrorCount === executed.errorCount;
        if (!onlyNetworkErrors) {
          new Notice(ui("DriveBridge sync completed with errors. Check DriveBridge settings for details.", "DriveBridge の同期中にエラーが発生しました。設定画面で詳細を確認してください。"), 10000);
        }
        this.showProgressModal(this.formatErrorModalMessage("DriveBridge sync completed with errors.", executed.errors), {
          current: executed.processedBytes,
          total: executed.totalBytes,
          unit: "bytes",
          complete: true
        });
      } else {
        if (!quiet) {
          const reviewSuffix = this.reviewCount ? ` ${this.reviewCount} conflict(s) need review.` : "";
          new Notice(incomplete ? `DriveBridge sync incomplete.${reviewSuffix}` : "DriveBridge sync complete.", incomplete ? 10000 : 5000);
        }
        this.updateSyncProgress({
          phase: "Sync",
          current: executed.processedBytes,
          total: executed.totalBytes,
          unit: "bytes",
          message: "Sync complete.",
          complete: true
        });
        if (!quiet) {
          this.scheduleProgressModalClose(1800);
        }
      }
    } catch (err) {
      const failure = this.errorRecord({ path: "(sync)", action: "sync" }, err);
      this.settings.lastSyncSummary = this.formatFatalErrorSummary(failure, Date.now() - started);
      this.settings.lastSyncHadErrors = true;
      this.settings.lastSyncStatus = "failed";
      await this.safeWriteJournal({
        startedAt: new Date(started).toISOString(),
        finishedAt: new Date().toISOString(),
        dryRun,
        fatalError: failure
      });
      await this.saveSettings();
      if (!this.isNetworkFailure(err)) {
        const noticeDetail = isJapanese() && failure.code === "DRIVEBRIDGE_LARGE_DELETE" ? "大量削除の確認が必要です。" : failure.message;
        new Notice(ui(`DriveBridge failed: ${failure.message}. Check DriveBridge settings for details.`, `DriveBridge が停止しました: ${noticeDetail} 詳細は設定画面を確認してください。`), 10000);
      }
      this.showProgressModal(this.formatErrorModalMessage("DriveBridge failed.", [failure]), this.lastProgressForModal());
      if (err && err.code === "DRIVEBRIDGE_LARGE_DELETE" && this.progressModal) {
        this.progressModal.setReviewAction(() => {
          if (this.syncing) {
            new Notice(ui("Wait for the current sync to finish, then try again.", "同期処理の終了を待ってから、もう一度押してください。"));
            return;
          }
          this.progressModal.close();
          this.syncNow({ dryRun: false, reviewDeletesOnly: true });
        });
      }
      console.error("[drivebridge-obsidian-sync]", err);
    } finally {
      try {
        await this.safeFlushOperationJournal(true);
        try {
          await this.flushSyncDetailBuffer();
        } catch (err) {
          console.warn("[drivebridge-obsidian-sync] sync detail flush failed during cleanup", err);
        }
        try {
          await this.flushDirtyQueue();
        } catch (err) {
          console.warn("[drivebridge-obsidian-sync] dirty queue flush failed during cleanup", err);
        }
      } finally {
        this.remoteChildCache = new Map();
        this.folderCache = new Map();
        this.remoteInfoCache = new Map();
        this.localHashCache = new Map();
        this.activeSyncContext = null;
        this.activeTransferProgress = null;
        this.overallProgressContext = null;
        this.syncing = false;
        this.activeOperation = "";
        this.syncUiQuiet = false;
        this.skipChangedFilesDuringSync = false;
        this.clearSyncStatus();
        this.startPendingRemoteIndexRepair();
      }
    }
  }

  async buildSyncContext() {
    await this.ensureAccessToken();
    const rootFolderId = await this.ensureRootFolder();
    const snapshot = await this.loadSnapshot();
    const local = await this.scanLocalVault(snapshot);
    const remoteState = await this.scanRemoteVault(rootFolderId);
    return {
      rootFolderId,
      snapshot,
      local,
      remote: remoteState.files,
      remoteDeleted: remoteState.deleted,
      remoteSnapshotAt: remoteState.snapshotAt || 0,
      remoteSnapshotFileId: remoteState.snapshotFileId || "",
      remoteSnapshotModifiedTime: remoteState.snapshotModifiedTime || "",
      remoteSnapshotMergeBase: remoteState.mergeBaseFiles || remoteState.files || {},
      remoteFolders: remoteState.folders || {},
      remoteFolderIndexComplete: Boolean(remoteState.folderIndexComplete),
      remoteSnapshotFromFullScan: Boolean(remoteState.fromFullScan),
      remoteSnapshotMissing: Boolean(remoteState.snapshotMissing),
      remoteChangesApplied: Boolean(remoteState.changesApplied),
      remoteChangesNextPageToken: remoteState.nextPageToken || "",
      localScanWasFull: Boolean(this.lastLocalScanMeta && this.lastLocalScanMeta.full),
      localDirtyVersionsScanned: this.lastLocalScanMeta && this.lastLocalScanMeta.dirtyVersionsScanned || {}
    };
  }

  isCurrentRuntime() {
    const runtimeHost = typeof globalThis !== "undefined" ? globalThis : window;
    return !this.runtimeEpoch || runtimeHost[RUNTIME_EPOCH_KEY] === this.runtimeEpoch;
  }

  assertCurrentRuntime() {
    if (!this.isCurrentRuntime()) {
      const error = new Error("A newer DriveBridge runtime replaced this instance. The stale callback stopped before changing Google Drive.");
      error.code = "DRIVEBRIDGE_STALE_RUNTIME";
      throw error;
    }
  }

  async rebuildRemoteSnapshotFromDrive() {
    if (this.syncing) {
      if (this.activeOperation === "repair") {
        new Notice("DriveBridge remote index Repair is already running.");
        return;
      }
      this.remoteIndexRepairPending = true;
      this.showProgressModal([
        "REPAIR REMOTE INDEX — QUEUED",
        "A Normal/automatic sync is finishing first.",
        "Repair will start automatically as soon as that operation releases DriveBridge.",
        "Do not press Normal sync again. Keep Obsidian open."
      ].join("\n"));
      new Notice("DriveBridge Repair queued. It will start automatically after the current Normal sync finishes.", 12000);
      return;
    }
    const started = Date.now();
    this.syncing = true;
    this.activeOperation = "repair";
    this.remoteIndexRepairPending = false;
    try {
      this.updateSyncProgress({
        phase: "REPAIR REMOTE INDEX",
        current: 0,
        total: 0,
        message: "Repair mode is scanning Google Drive metadata. This is not a normal file sync or backup. No local note content is being uploaded or downloaded."
      });
      new Notice("DriveBridge REPAIR started. This rebuilds the remote index; it is not a normal sync or backup.", 10000);
      await this.ensureAccessToken();
      const rootFolderId = await this.ensureRootFolder();
      let previousDeleted = {};
      try {
        const previousRemoteState = await this.loadRemoteSnapshotFile(rootFolderId);
        previousDeleted = previousRemoteState ? previousRemoteState.deleted || {} : {};
      } catch (err) {
        console.warn("[drivebridge-obsidian-sync] Could not preserve existing tombstones during rebuild", err);
      }
      const files = {};
      await this.scanRemoteFolder(rootFolderId, "", files);
      const preservedDeleted = this.mergeRemoteDeleteTombstones(previousDeleted, {}, files);
      await this.writeRemoteSnapshotFile(rootFolderId, files, preservedDeleted);
      const count = Object.keys(files).length;
      this.settings.lastSyncSummary = this.formatRemoteIndexRepairSuccess(
        count,
        Object.keys(preservedDeleted).length,
        Date.now() - started
      );
      this.settings.duplicateGuardAfterRebuild = true;
      this.settings.lastSyncHadErrors = false;
      await this.saveSettings();
      new Notice(`DriveBridge REPAIR COMPLETE: indexed ${count} Drive file(s). Next, run Normal Preview and Normal sync.`, 12000);
      this.showProgressModal(this.settings.lastSyncSummary);
      this.scheduleProgressModalClose(6000);
    } catch (err) {
      const failure = this.errorRecord({ path: REMOTE_SNAPSHOT_FILE, action: "rebuildRemoteSnapshot" }, err);
      this.settings.lastSyncSummary = this.formatRemoteIndexRepairFailure(failure, Date.now() - started);
      this.settings.lastSyncHadErrors = true;
      await this.saveSettings();
      new Notice(`DriveBridge REPAIR STOPPED: ${failure.message}. Normal sync was not run.`, 15000);
      this.showProgressModal(this.settings.lastSyncSummary);
      console.error("[drivebridge-obsidian-sync]", err);
    } finally {
      this.syncing = false;
      this.activeOperation = "";
      this.clearSyncStatus();
    }
  }

  formatRemoteIndexRepairSuccess(count, preservedTombstones, elapsedMs) {
    return [
      "REPAIR REMOTE INDEX — COMPLETE",
      "Operation type: metadata index repair (not Normal sync / not a file backup)",
      `Completed at: ${formatLogDateTime(new Date())}`,
      `Elapsed: ${(elapsedMs / 1000).toFixed(1)}s`,
      `DriveBridge version: ${this.manifest.version}`,
      `Remote files indexed: ${count}`,
      `Delete tombstones preserved: ${preservedTombstones}`,
      "Local notes uploaded/downloaded: 0",
      `Local ${SNAPSHOT_FILE} changed: no`,
      "Next: run Normal Preview, then Normal sync."
    ].join("\n");
  }

  formatRemoteIndexRepairFailure(failure, elapsedMs) {
    return [
      "REPAIR REMOTE INDEX — STOPPED WITH ERROR",
      "Operation type: metadata index repair (not Normal sync / not a file backup)",
      `Stopped at: ${formatLogDateTime(new Date())}`,
      `Elapsed: ${(elapsedMs / 1000).toFixed(1)}s`,
      `Stopped while processing: ${failure.path || REMOTE_SNAPSHOT_FILE}`,
      `Reason: ${failure.message || "Unknown error"}`,
      "Result: the repaired remote index was not completed.",
      "Normal sync was not run. Drive files were not automatically deleted by this failed repair.",
      "Next: resolve the displayed cause, run Repair again, and wait for REPAIR COMPLETE before Normal Preview/Normal sync."
    ].join("\n");
  }

  async scanDuplicateRepairPlan() {
    if (this.syncing) throw new Error("DriveBridge is already running.");
    this.syncing = true;
    try {
      this.assertCurrentRuntime();
      await this.ensureAccessToken();
      const rootFolderId = await this.ensureRootFolder();
      const files = {};
      const duplicateGroups = [];
      await this.scanRemoteFolder(rootFolderId, "", files, { duplicateGroups, continueOnDuplicate: true });
      const groups = duplicateGroups.map((group) => {
        const candidates = group.candidates.slice().sort(compareRemoteCreationOrder);
        const filesOnly = candidates.every((item) => item.mimeType !== "application/vnd.google-apps.folder");
        const safe = filesOnly && candidates.length >= 2 && candidates.every((item) => sameDriveContentExact(candidates[0], item));
        return {
          key: md5Hex(new TextEncoder().encode(`${group.parentId}\n${group.path}\n${group.mimeType}`).buffer),
          path: group.path,
          parentId: group.parentId,
          mimeType: group.mimeType,
          candidates,
          canonicalId: safe ? candidates[0].id : "",
          extraIds: safe ? candidates.slice(1).map((item) => item.id) : [],
          safe,
          reason: safe ? "same size and non-empty MD5" : "different content, missing MD5, or folder duplicate"
        };
      });
      const plan = { version: 1, rootFolderId, createdAt: new Date().toISOString(), groups };
      plan.digest = md5Hex(new TextEncoder().encode(JSON.stringify(plan)).buffer);
      await this.writePluginDataFile(REPAIR_PLAN_FILE, JSON.stringify(plan, null, 2));
      await this.enqueueDuplicateRepairReviews(groups.filter((group) => !group.safe));
      this.settings.lastRecoverySummary = withDisplayLogTime(`Duplicate repair preview\nGroups: ${groups.length}\nSafe to isolate: ${groups.filter((g) => g.safe).length}\nManual review: ${groups.filter((g) => !g.safe).length}\nPlan digest: ${plan.digest}`);
      await this.saveSettings();
      new Notice(`DriveBridge found ${groups.length} duplicate group(s). Review the preview before Apply.`, 10000);
      return plan;
    } finally {
      this.syncing = false;
      this.activeOperation = "";
      this.clearSyncStatus();
    }
  }

  startPendingRemoteIndexRepair() {
    if (!this.remoteIndexRepairPending || this.syncing) return;
    window.setTimeout(() => {
      if (this.remoteIndexRepairPending && !this.syncing) {
        this.rebuildRemoteSnapshotFromDrive();
      }
    }, 0);
  }

  async applyDuplicateRepairPlan() {
    if (this.syncing) throw new Error("DriveBridge is already running.");
    this.syncing = true;
    try {
      this.assertCurrentRuntime();
      const plan = await this.readPluginDataJson(REPAIR_PLAN_FILE);
      if (!plan || plan.version !== 1 || !plan.digest) throw new Error("Run duplicate repair Preview before Apply.");
      const claimedDigest = plan.digest;
      const unsignedPlan = Object.assign({}, plan);
      delete unsignedPlan.digest;
      if (md5Hex(new TextEncoder().encode(JSON.stringify(unsignedPlan)).buffer) !== claimedDigest) {
        throw new Error("The duplicate repair plan changed after Preview. Preview again.");
      }
      await this.ensureAccessToken();
      const rootFolderId = await this.ensureRootFolder();
      if (rootFolderId !== plan.rootFolderId) throw new Error("The DriveBridge root changed after Preview. Preview again.");
      let isolated = 0;
      for (const group of plan.groups.filter((item) => item.safe)) {
        const current = await this.findRemoteItemsByExactName(group.parentId, basename(group.path), group.mimeType);
        const currentIds = current.map((item) => item.id).sort();
        const plannedIds = group.candidates.map((item) => item.id).sort();
        if (JSON.stringify(currentIds) !== JSON.stringify(plannedIds) || !current.every((item) => sameDriveContentExact(current[0], item))) {
          throw new Error(`Duplicate group changed after Preview: ${group.path}. Nothing further was isolated.`);
        }
        for (const id of group.extraIds) {
          this.assertCurrentRuntime();
          await this.trashRemote(id);
          isolated++;
        }
      }
      const files = {};
      const remaining = [];
      await this.scanRemoteFolder(rootFolderId, "", files, { duplicateGroups: remaining, continueOnDuplicate: true });
      if (!remaining.length) {
        const previousRemoteState = await this.loadRemoteSnapshotFile(rootFolderId);
        const preservedDeleted = this.mergeRemoteDeleteTombstones(previousRemoteState && previousRemoteState.deleted || {}, {}, files);
        await this.writeRemoteSnapshotFile(rootFolderId, files, preservedDeleted);
      }
      this.settings.lastRecoverySummary = withDisplayLogTime(`Duplicate repair Apply\nItems isolated to Drive trash: ${isolated}\nRemaining duplicate groups: ${remaining.length}${remaining.length ? "\nResolve Manual Review items, then Preview again." : "\nRemote snapshot rebuilt."}`);
      await this.saveSettings();
      return { isolated, remaining: remaining.length };
    } finally {
      this.syncing = false;
      this.clearSyncStatus();
    }
  }

  async buildSyncPlan(context) {
    const allPaths = Array.from(new Set([
      ...Object.keys(context.local),
      ...Object.keys(context.remote),
      ...Object.keys(context.snapshot),
      ...Object.keys(context.remoteDeleted || {})
    ])).sort();
    const entries = [];
    const stats = newEmptyStats();
    const progressStartedAt = this.overallProgressContext && this.overallProgressContext.startedAt || Date.now();
    this.overallProgressContext = {
      startedAt: progressStartedAt,
      etaStartedAt: Date.now(),
      completedItems: 0,
      totalItems: allPaths.length,
      totalBytes: 0
    };
    this.updateSyncProgress({
      phase: "Preview plan",
      current: 0,
      total: allPaths.length,
      unit: "items",
      message: "Comparing Local and Google Drive state..."
    });
    for (let pathIndex = 0; pathIndex < allPaths.length; pathIndex++) {
      const path = allPaths[pathIndex];
      this.overallProgressContext.completedItems = pathIndex;
      let entry = this.planPath(path, context);
      if (entry.reason === "same-size files on both sides require content verification") {
        const localItem = context.local[path];
        if (Number(localItem && localItem.size || 0) > LOCAL_HASH_MAX_BYTES) {
          entry = { path, action: "conflict", reason: "large same-size files require manual review" };
        } else {
          const same = await this.hasSameContent(path, localItem, context.remote[path]);
          entry = same
            ? { path, action: "adopt", reason: "same content verified during first scan" }
            : { path, action: "conflict", reason: "different content verified during first scan" };
        }
      }
      entries.push(entry);
      stats[entry.action] = (stats[entry.action] || 0) + 1;
      this.overallProgressContext.completedItems = pathIndex + 1;
      this.updateSyncProgress({
        phase: "Preview plan",
        current: pathIndex + 1,
        total: allPaths.length,
        unit: "items",
        action: entry.action,
        path
      });
    }
    const moveAwareEntries = await this.detectMoveEntries(entries, context);
    const timestampAwareEntries = await this.bypassBulkTimestampUpdate(moveAwareEntries, context);
    return { entries: timestampAwareEntries, stats: statsFromEntries(timestampAwareEntries) };
  }

  async bypassBulkTimestampUpdate(entries, context) {
    const bySlot = new Map();
    for (const entry of entries) {
      if (entry.action !== "upload" && entry.action !== "conflict") {
        continue;
      }
      if (!this.isBulkTimestampCandidate(entry, context)) {
        continue;
      }
      const localItem = context.local[entry.path];
      const slot = Math.floor(localItem.mtime / BULK_TIMESTAMP_SLOT_MS);
      const slotEntries = bySlot.get(slot) || [];
      slotEntries.push(entry.path);
      bySlot.set(slot, slotEntries);
    }

    const replacementsByPath = new Map();
    for (const [slot, paths] of bySlot.entries()) {
      if (paths.length < BULK_TIMESTAMP_MIN_FILES) {
        continue;
      }
      const slotStart = new Date(slot * BULK_TIMESTAMP_SLOT_MS).toISOString();
      for (const path of paths) {
        const localItem = context.local[path];
        if (Number(localItem && localItem.size || 0) > LOCAL_HASH_MAX_BYTES) {
          replacementsByPath.set(path, {
            action: "conflict",
            reason: `large bulk timestamp candidate requires manual review (${paths.length} files around ${slotStart})`
          });
        } else if (await this.hasSameContent(path, localItem, context.remote[path])) {
          replacementsByPath.set(path, {
            action: "adopt",
            reason: `bulk timestamp-only update content verified (${paths.length} files around ${slotStart})`
          });
        }
      }
    }
    if (!replacementsByPath.size) {
      return entries;
    }
    return entries.map((entry) => {
      const replacement = replacementsByPath.get(entry.path);
      return replacement ? Object.assign({}, entry, replacement) : entry;
    });
  }

  isBulkTimestampCandidate(entry, context) {
    const localItem = context.local[entry.path];
    const remoteItem = context.remote[entry.path];
    const previous = context.snapshot[entry.path];
    if (!localItem || !remoteItem || !previous || !previous.local || !previous.remote) {
      return false;
    }
    if (localItem.size !== remoteItem.size ||
        localItem.size !== previous.local.size ||
        localItem.size !== previous.remote.size) {
      return false;
    }
    if (!sameRemoteContent(previous.remote, remoteItem)) {
      return false;
    }
    if (previous.local.sha256 && localItem.sha256 && previous.local.sha256 !== localItem.sha256) {
      return false;
    }
    return Math.abs(previous.local.mtime - localItem.mtime) >= 2000;
  }

  async detectMoveEntries(entries, context) {
    if (this.settings.syncMode === "pull" || !this.settings.syncDeletes) {
      return entries;
    }
    const uploadCandidates = entries.filter((entry) => {
      return entry.action === "upload" && context.local[entry.path] && !context.remote[entry.path];
    });
    const deleteCandidates = entries.filter((entry) => {
      const previous = context.snapshot[entry.path];
      return entry.action === "deleteRemote" &&
        context.remote[entry.path] &&
        previous &&
        previous.local &&
        previous.remote;
    });
    if (!uploadCandidates.length || !deleteCandidates.length) {
      return entries;
    }

    const oldBySignature = new Map();
    const ambiguousSignatures = new Set();
    for (const entry of deleteCandidates) {
      const previous = context.snapshot[entry.path];
      const signature = moveSignatureFromSnapshot(previous);
      if (!signature) {
        continue;
      }
      if (oldBySignature.has(signature)) {
        ambiguousSignatures.add(signature);
        oldBySignature.delete(signature);
        continue;
      }
      oldBySignature.set(signature, entry);
    }

    const usedOldPaths = new Set();
    const movesByNewPath = new Map();
    for (const entry of uploadCandidates) {
      const signature = await this.moveSignatureForLocal(entry.path, context.local[entry.path], oldBySignature);
      if (!signature || ambiguousSignatures.has(signature)) {
        continue;
      }
      const oldEntry = oldBySignature.get(signature);
      if (!oldEntry || usedOldPaths.has(oldEntry.path)) {
        continue;
      }
      usedOldPaths.add(oldEntry.path);
      movesByNewPath.set(entry.path, {
        path: entry.path,
        fromPath: oldEntry.path,
        action: "moveRemote",
        reason: `local move detected from ${oldEntry.path}`
      });
    }
    if (!movesByNewPath.size) {
      return entries;
    }
    return entries
      .filter((entry) => !usedOldPaths.has(entry.path))
      .map((entry) => movesByNewPath.get(entry.path) || entry);
  }

  async moveSignatureForLocal(path, localItem, oldBySignature) {
    if (!localItem) {
      return "";
    }
    if (localItem.sha256) {
      const signature = `sha256:${localItem.size}:${localItem.sha256}`;
      if (oldBySignature.has(signature)) {
        return signature;
      }
    }
    const hasMd5Candidate = Array.from(oldBySignature.keys()).some((signature) => {
      return signature.startsWith(`md5:${localItem.size}:`);
    });
    if (!hasMd5Candidate) {
      return "";
    }
    const md5 = await this.localMd5ByPath(path);
    const signature = `md5:${localItem.size}:${md5}`;
    return oldBySignature.has(signature) ? signature : "";
  }

  planPath(path, context) {
    if (isExternalFilePath(path)) {
      return { path, action: "skip", reason: "external file path requires manual review; no sync or deletion" };
    }
    if (this.isExcluded(path)) {
      return { path, action: "skip", reason: "excluded" };
    }
    const localItem = context.local[path];
    const remoteItem = context.remote[path];
    const previous = context.snapshot[path];
    const remoteDeleted = context.remoteDeleted && context.remoteDeleted[path];

    if (!localItem && !remoteItem) {
      return { path, action: "skip", reason: "missing on both sides" };
    }
    const localChanged = localItem ? !previous || !sameLocal(previous.local, localItem) : Boolean(previous && previous.local);
    const remoteChanged = remoteItem ? !previous || !sameRemote(previous.remote, remoteItem) : Boolean(previous && previous.remote);

    if (localItem && !remoteItem && this.settings.syncDeletes && this.settings.syncMode !== "push") {
      if (remoteDeleted && this.remoteDeleteTombstoneIsFresh(remoteDeleted)) {
        if (this.localChangedAfterRemoteDeletion(localItem, remoteDeleted)) {
          return { path, action: "skip", reason: "local changed after remote deletion tombstone; manual review required" };
        }
        return { path, action: "deleteLocal", reason: "remote deletion tombstone detected" };
      }
      if (this.settings.syncMode === "pull") {
        return { path, action: "skip", reason: "pull mode remote missing without a trusted deletion tombstone" };
      }
      if (previous && previous.remote && (this.settings.syncMode === "pull" || !localChanged)) {
        return { path, action: "skip", reason: "remote missing without deletion tombstone; kept local for manual review" };
      }
    }
    if (!localItem && remoteItem && previous && previous.local && this.settings.syncDeletes && this.settings.syncMode !== "pull") {
      if (this.remoteSnapshotNewerThanLocalSync(context)) {
        return { path, action: "download", reason: "remote snapshot is newer than this device; local deletion not trusted" };
      }
      if (this.settings.syncMode === "push" || !remoteChanged) {
        return { path, action: "deleteRemote", reason: "local deletion detected" };
      }
    }
    if (localItem && localItem.size > this.maxFileSizeBytes()) {
      return { path, action: "skip", reason: `local file exceeds ${this.settings.maxFileSizeMb} MB` };
    }
    if (remoteItem && remoteItem.size > this.maxFileSizeBytes()) {
      return { path, action: "skip", reason: `remote file exceeds ${this.settings.maxFileSizeMb} MB` };
    }

    if (this.settings.syncMode === "push") {
      return this.planPushOnly(path, localItem, remoteItem, previous, localChanged);
    }
    if (this.settings.syncMode === "pull") {
      return this.planPullOnly(path, localItem, remoteItem, previous, remoteChanged);
    }

    if (localItem && !remoteItem) {
      if (previous && previous.remote && this.settings.syncDeletes && !localChanged) {
        return { path, action: "skip", reason: "remote missing without deletion tombstone; kept local for manual review" };
      }
      return { path, action: "upload", reason: "local only" };
    }
    if (!localItem && remoteItem) {
      if (previous && previous.local && this.settings.syncDeletes && !remoteChanged) {
        if (this.remoteSnapshotNewerThanLocalSync(context)) {
          return { path, action: "download", reason: "remote snapshot is newer than this device; local deletion not trusted" };
        }
        return { path, action: "deleteRemote", reason: "local deletion detected" };
      }
      return { path, action: "download", reason: "remote only" };
    }
    if (!previous && localItem && remoteItem) {
      if (sameSize(localItem, remoteItem)) {
        return { path, action: "conflict", reason: "same-size files on both sides require content verification" };
      }
      return { path, action: "conflict", reason: "different files on first scan" };
    }
    if (!localChanged && !remoteChanged) {
      return { path, action: "skip", reason: "unchanged" };
    }
    if (localChanged && remoteChanged) {
      return { path, action: "conflict", reason: "changed on both sides" };
    }
    if (remoteChanged) {
      return { path, action: "download", reason: "remote changed" };
    }
    return { path, action: "upload", reason: "local changed" };
  }

  planPushOnly(path, localItem, remoteItem, previous, localChanged) {
    if (!localItem && remoteItem) {
      if (previous && previous.local && this.settings.syncDeletes) {
        return { path, action: "deleteRemote", reason: "push mode local deletion" };
      }
      return { path, action: "skip", reason: "push mode ignores remote-only file" };
    }
    if (localItem && !remoteItem) {
      return { path, action: "upload", reason: "push mode local only" };
    }
    if (!localChanged) {
      return { path, action: "adopt", reason: "push mode unchanged" };
    }
    return { path, action: "upload", reason: "push mode local changed" };
  }

  planPullOnly(path, localItem, remoteItem, previous, remoteChanged) {
    if (localItem && !remoteItem) {
      if (previous && previous.remote && this.settings.syncDeletes) {
        return { path, action: "skip", reason: "pull mode remote missing without a trusted deletion tombstone" };
      }
      return { path, action: "skip", reason: "pull mode ignores local-only file" };
    }
    if (!localItem && remoteItem) {
      return { path, action: "download", reason: "pull mode remote only" };
    }
    if (!remoteChanged) {
      return { path, action: "adopt", reason: "pull mode unchanged" };
    }
    return { path, action: "download", reason: "pull mode remote changed" };
  }

  confirmLargeDelete(entries, plan, guardReason) {
    return new Promise((resolve) => new DriveBridgeLargeDeleteModal(this.app, entries, plan, guardReason, resolve).open());
  }

  assertRealSyncAllowed(context, plan, approvedDeleteDigest = "") {
    const snapshotEmpty = Object.keys(context.snapshot).length === 0;
    const hasLocal = Object.keys(context.local).length > 0;
    const hasRemote = Object.keys(context.remote).length > 0;
    if (this.settings.safeInitialSync && snapshotEmpty && hasLocal && hasRemote) {
      if (!this.settings.allowFirstRealSync || this.settings.approvedFirstSyncDigest !== context.planDigest) {
        throw new Error("First real sync is protected. Run Preview, then approve that exact plan with 'Allow first real sync once'.");
      }
    }
    const dangerousDeletes = plan.entries.filter((entry) => entry.action === "deleteLocal" || entry.action === "deleteRemote");
    if (dangerousDeletes.length && !this.settings.syncDeletes) {
      throw new Error("Delete actions were planned while delete sync is disabled.");
    }
    if (dangerousDeletes.length) {
      const totalKnown = Math.max(1, Object.keys(context.snapshot).length, Object.keys(context.local).length, Object.keys(context.remote).length);
      const deleteRatio = dangerousDeletes.length / totalKnown;
      const unexpectedlyEmpty = Object.keys(context.snapshot).length > 0 &&
        (Object.keys(context.local).length === 0 || Object.keys(context.remote).length === 0);
      const largeDelete = dangerousDeletes.length >= 10 || deleteRatio >= 0.2 || unexpectedlyEmpty;
      if (largeDelete && (!approvedDeleteDigest || approvedDeleteDigest !== context.planDigest)) {
        const error = new Error(`Large delete safeguard: ${dangerousDeletes.length} delete(s) need review. Run Normal sync to review and approve them.`);
        error.code = "DRIVEBRIDGE_LARGE_DELETE";
        error.guardReason = ui(`${dangerousDeletes.length} planned deletion(s) / ${totalKnown} known files (${(deleteRatio * 100).toFixed(1)}%)${unexpectedlyEmpty ? "; one side is empty." : "."}`, `削除予定 ${dangerousDeletes.length} 件 / 既知ファイル ${totalKnown} 件（${(deleteRatio * 100).toFixed(1)}%）${unexpectedlyEmpty ? "。片側のファイルが空です。" : "。"}`);
        error.largeDeleteEntries = dangerousDeletes;
        throw error;
      }
    }
    if (!snapshotEmpty) {
      const changedFiles = plan.entries.filter((e) => e.action !== "skip" && e.action !== "adopt").length;
      const totalLocalFiles = Object.keys(context.local).length;
      const threshold = this.protectModifyRatio();
      if (threshold >= 0 && threshold < 1 && totalLocalFiles > 20 && changedFiles / totalLocalFiles > threshold) {
        throw new Error(`Safeguard triggered: too many files would change (${changedFiles}/${totalLocalFiles}, ${Math.round((changedFiles / totalLocalFiles) * 100)}%). Increase Protect modify percentage only after Preview looks correct.`);
      }
    }
  }

  protectModifyRatio() {
    const value = Number(this.settings.protectModifyPercentage);
    if (!Number.isFinite(value)) {
      return DEFAULT_SETTINGS.protectModifyPercentage / 100;
    }
    return Math.max(0, Math.min(100, value)) / 100;
  }

  newUploadParentPathCounts(plan, context) {
    const counts = {};
    for (const entry of plan.entries || []) {
      if (entry.action !== "upload" || context.remote[entry.path]) {
        continue;
      }
      const parent = parentPath(entry.path);
      counts[parent] = (counts[parent] || 0) + 1;
    }
    return counts;
  }

  shouldUseDuplicateGuard(context, entry, existingRemote) {
    if (existingRemote || !entry || entry.action !== "upload") {
      return false;
    }
    const mode = this.settings.duplicateGuardMode || DEFAULT_SETTINGS.duplicateGuardMode;
    if (mode === "off") {
      return false;
    }
    return true;
  }

  shouldRefreshDuplicateGuardPreflight() {
    return (this.settings.duplicateGuardMode || DEFAULT_SETTINGS.duplicateGuardMode) === "strict";
  }

  shouldUseExactNameDuplicateGuard(context, entry, existingRemote) {
    if (existingRemote || !entry || entry.action !== "upload") {
      return false;
    }
    const mode = this.settings.duplicateGuardMode || DEFAULT_SETTINGS.duplicateGuardMode;
    if (mode !== "auto") {
      return false;
    }
    const parent = parentPath(entry.path);
    const parentCounts = context.newUploadParentPathCounts || {};
    return Number(parentCounts[parent] || 1) <= 1;
  }

  duplicateGuardFolderPathSet() {
    return new Set(String(this.settings.duplicateGuardFolderPaths || "")
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean));
  }

  rememberDuplicateGuardFolder(folderPath) {
    const normalized = folderPath || "/";
    const paths = this.duplicateGuardFolderPathSet();
    paths.add(normalized);
    this.settings.duplicateGuardFolderPaths = Array.from(paths).sort().join("\n");
  }

  async executePlan(context, plan, runId, options = {}) {
    this.activeSyncContext = context;
    const nextSnapshot = Object.assign({}, context.snapshot);
    const stats = newEmptyStats();
    const errors = [];
    const skippedChanged = [];
    const skippedSafe = [];
    const remoteSnapshotUpdates = {};
    const remoteMutations = {};
    const remoteDeleted = {};
    const reviewItems = [];
    const skipDonePaths = options.skipDonePaths || new Set();
    const passiveEntries = plan.entries.filter((entry) => entry.action === "skip" || entry.action === "adopt");
    for (const entry of passiveEntries) {
      if (entry.action === "skip") {
        if (isExternalFilePath(entry.path)) {
          await this.pushBoundedSyncDetail(skippedSafe, "skippedSafe", this.skipRecord(entry, new Error(entry.reason)));
        }
        if (entry.reason === "missing on both sides") {
          delete nextSnapshot[entry.path];
        }
        stats.skip++;
      } else {
        nextSnapshot[entry.path] = this.snapshotFrom(context.local[entry.path], context.remote[entry.path]);
        stats.adopt++;
      }
    }
    let processed = passiveEntries.length;
    let processedBytes = 0;
    let errorCount = 0;
    let networkErrorCount = 0;
    let notifiableErrorCount = 0;
    let skippedChangedCount = 0;
    let skippedSafeCount = passiveEntries.filter((entry) => entry.action === "skip" && isExternalFilePath(entry.path)).length;
    let batchFiles = 0;
    let batchBytes = 0;
    let currentStage = -1;
    const orderedEntries = this.orderPlanEntries(plan.entries.filter((entry) => {
      return entry.action !== "skip" && entry.action !== "adopt";
    }));
    const totalBytes = orderedEntries.reduce((sum, entry) => {
      return sum + this.progressBytesForEntry(entry, context);
    }, 0);
    this.overallProgressContext = {
      startedAt: Date.now(),
      completedItems: 0,
      totalItems: orderedEntries.length,
      totalBytes
    };
    for (let entryIndex = 0; entryIndex < orderedEntries.length; entryIndex++) {
      const entry = orderedEntries[entryIndex];
      const entryBytes = this.progressBytesForEntry(entry, context);
      this.overallProgressContext.completedItems = entryIndex;
      const entryStage = this.syncStageForEntry(entry);
      if (currentStage >= 0 && entryStage !== currentStage) {
        await this.flushOperationJournal(true);
        this.remoteInfoCache = new Map();
        batchFiles = 0;
        batchBytes = 0;
        await sleep(0);
      }
      currentStage = entryStage;
      if (batchFiles === 0) {
        await this.prefetchRemoteInfoForEntries(
          orderedEntries.slice(entryIndex, entryIndex + this.syncBatchFileLimit()),
          context
        );
      }
      if (skipDonePaths.has(entry.path)) {
        const localItem = context.local[entry.path];
        const remoteItem = context.remote[entry.path];
        if (await this.hasSameContent(entry.path, localItem, remoteItem)) {
          nextSnapshot[entry.path] = this.snapshotFrom(localItem, remoteItem);
          stats.adopt++;
          await this.updateOperation(runId, entry, "skipped", context, new Error("Previous operation result was reverified and adopted."));
          processedBytes += entryBytes;
          this.overallProgressContext.completedItems = entryIndex + 1;
          this.updateSyncProgress({
            phase: this.syncStageName(currentStage),
            current: processedBytes,
            total: totalBytes,
            unit: "bytes",
            action: "adopt",
            path: entry.path
          });
          continue;
        }
      }
      processed++;
      this.updateSyncProgress({
        phase: this.syncStageName(currentStage),
        current: processedBytes,
        total: totalBytes,
        unit: "bytes",
        action: entry.action,
        path: entry.path
      });
      this.activeTransferProgress = {
        completedBytes: processedBytes,
        entryBytes,
        totalBytes,
        transferredBytes: 0
      };
      try {
        await this.updateOperation(runId, entry, "in_progress", context);
        const executionResult = await this.executeEntry(
          entry,
          context,
          nextSnapshot,
          stats,
          remoteDeleted,
          remoteMutations,
          reviewItems,
          runId
        );
        if (executionResult && executionResult.unsettled) {
          this.markPlanEntryDirty(entry);
        }
        await this.updateOperation(runId, entry, "done", context, null, {
          phase: "remote_verified",
          remoteResult: Object.prototype.hasOwnProperty.call(remoteMutations, entry.path)
            ? remoteMutations[entry.path]
            : undefined
        });
      } catch (err) {
        if (this.shouldSkipChangedDuringSync(err)) {
          this.markPlanEntryDirty(entry);
          skippedChangedCount++;
          await this.pushBoundedSyncDetail(skippedChanged, "skippedChanged", this.skipRecord(entry, err));
          this.recordRemoteSnapshotUpdate(remoteSnapshotUpdates, entry, err);
          stats.skip++;
          await this.updateOperation(runId, entry, "skipped", context, err);
          continue;
        }
        if (this.shouldSkipSafeConflict(err)) {
          this.markPlanEntryDirty(entry);
          skippedSafeCount++;
          await this.pushBoundedSyncDetail(skippedSafe, "skippedSafe", this.skipRecord(entry, err));
          stats.skip++;
          await this.updateOperation(runId, entry, "skipped", context, err);
          continue;
        }
        const error = this.errorRecord(entry, err);
        this.markPlanEntryDirty(entry);
        errorCount++;
        const networkFailure = this.isNetworkFailure(err);
        if (networkFailure) {
          networkErrorCount++;
        }
        await this.pushBoundedSyncDetail(errors, "error", error);
        stats.error++;
        await this.updateOperation(runId, entry, "failed", context, err);
        if (!networkFailure) {
          notifiableErrorCount++;
          if (notifiableErrorCount <= 3) {
            new Notice(`DriveBridge error: ${error.action} ${error.path}: ${error.message}`, 10000);
          } else if (notifiableErrorCount === 4) {
            new Notice(`More DriveBridge errors occurred. See developer console for details.`, 10000);
          }
        }
        this.showProgressModal(this.formatErrorModalMessage(`DriveBridge sync error ${stats.error}. Continuing...`, [error]), {
          current: processedBytes,
          total: totalBytes,
          unit: "bytes"
        });
        console.error("[drivebridge-obsidian-sync]", entry, err);
      } finally {
        this.activeTransferProgress = null;
        processedBytes += entryBytes;
        this.overallProgressContext.completedItems = entryIndex + 1;
        batchFiles++;
        batchBytes += entryBytes;
        this.updateSyncProgress({
          phase: this.syncStageName(currentStage),
          current: processedBytes,
          total: totalBytes,
          unit: "bytes",
          action: entry.action,
          path: entry.path
        });
        if (batchFiles >= this.syncBatchFileLimit() || batchBytes >= this.syncBatchByteLimit()) {
          await this.flushOperationJournal(true);
          batchFiles = 0;
          batchBytes = 0;
          this.remoteInfoCache = new Map();
          await sleep(0);
        }
      }
    }
    await this.verifyCreatedUploadDuplicates(context, orderedEntries, nextSnapshot, remoteMutations, runId);
    await this.flushOperationJournal(true);
    this.activeSyncContext = null;
    return {
      nextSnapshot,
      stats,
      errors,
      errorCount,
      networkErrorCount,
      skippedChanged,
      skippedChangedCount,
      skippedSafe,
      skippedSafeCount,
      detailsTruncated: errorCount > errors.length ||
        skippedChangedCount > skippedChanged.length ||
        skippedSafeCount > skippedSafe.length,
      remoteDeleted,
      remoteSnapshotUpdates,
      remoteMutations,
      reviewItems,
      processed,
      total: plan.entries.length,
      processedBytes,
      totalBytes
    };
  }

  recordRemoteSnapshotUpdate(remoteSnapshotUpdates, entry, err) {
    if (!entry || !err || !err.hasCurrentRemote) {
      return;
    }
    remoteSnapshotUpdates[entry.path] = err.currentRemote || null;
  }

  syncBatchFileLimit() {
    return this.isMobileRuntime() && this.settings.mobileLightweightMode !== false
      ? MOBILE_BATCH_FILE_LIMIT
      : DESKTOP_BATCH_FILE_LIMIT;
  }

  syncBatchByteLimit() {
    return this.isMobileRuntime() && this.settings.mobileLightweightMode !== false
      ? MOBILE_BATCH_BYTE_LIMIT
      : DESKTOP_BATCH_BYTE_LIMIT;
  }

  async pushBoundedSyncDetail(target, type, record) {
    if (target.length < SYNC_DETAIL_MEMORY_LIMIT) {
      target.push(record);
    }
    await this.appendSyncDetail(type, record);
  }

  async appendSyncDetail(type, record) {
    if (!this.app || !this.app.vault || !this.app.vault.adapter || typeof this.app.vault.adapter.append !== "function") {
      return;
    }
    this.syncDetailBuffer = this.syncDetailBuffer || [];
    this.syncDetailBuffer.push(`${JSON.stringify({ type, record })}\n`);
    if (this.syncDetailBuffer.length >= 20) {
      await this.flushSyncDetailBuffer();
    }
  }

  async flushSyncDetailBuffer() {
    if (!this.syncDetailBuffer || !this.syncDetailBuffer.length ||
        !this.app || !this.app.vault || typeof this.app.vault.adapter.append !== "function") {
      return;
    }
    const content = this.syncDetailBuffer.join("");
    this.syncDetailBuffer = [];
    try {
      await this.ensureAdapterFolderPath(this.pluginDataDir());
      await this.app.vault.adapter.append(this.pluginDataPath(SYNC_DETAIL_FILE), content);
    } catch (err) {
      console.warn("[drivebridge-obsidian-sync] could not append sync detail", err);
    }
  }

  async resetSyncDetailLog() {
    if (!this.app || !this.app.vault || !this.app.vault.adapter) {
      return;
    }
    try {
      await this.writePluginDataFile(SYNC_DETAIL_FILE, "");
      this.syncDetailBuffer = [];
    } catch (err) {
      console.warn("[drivebridge-obsidian-sync] could not reset sync detail log", err);
    }
  }

  progressBytesForEntry(entry, context) {
    if (!entry || entry.action === "skip" || entry.action === "adopt") {
      return 0;
    }
    const localItem = context.local[entry.path];
    const remoteItem = context.remote[entry.path];
    if (entry.action === "upload") {
      return localItem && localItem.size ? localItem.size : 0;
    }
    if (entry.action === "download") {
      return remoteItem && remoteItem.size ? remoteItem.size : 0;
    }
    if (entry.action === "deleteRemote") {
      return remoteItem && remoteItem.size ? remoteItem.size : 0;
    }
    if (entry.action === "deleteLocal") {
      return localItem && localItem.size ? localItem.size : 0;
    }
    if (entry.action === "moveRemote") {
      return 0;
    }
    if (entry.action === "conflict") {
      return (localItem && localItem.size ? localItem.size : 0) +
        (remoteItem && remoteItem.size ? remoteItem.size : 0);
    }
    return Math.max(
      localItem && localItem.size ? localItem.size : 0,
      remoteItem && remoteItem.size ? remoteItem.size : 0
    );
  }

  orderPlanEntries(entries) {
    const weight = {
      skip: 0,
      adopt: 0,
      upload: 1,
      download: 1,
      moveRemote: 1,
      conflict: 3,
      deleteRemote: 4,
      deleteLocal: 4
    };
    return entries.slice().sort((a, b) => {
      const aw = weight[a.action] === undefined ? 1 : weight[a.action];
      const bw = weight[b.action] === undefined ? 1 : weight[b.action];
      if (aw !== bw) {
        return aw - bw;
      }
      if (a.action === "deleteLocal" || a.action === "deleteRemote") {
        return b.path.length - a.path.length;
      }
      if (this.settings.mobileLightweightMode !== false) {
        const ar = this.mobileResourcePriority(a);
        const br = this.mobileResourcePriority(b);
        if (ar !== br) {
          return ar - br;
        }
        const as = this.entryTransferSize(a, this.activeSyncContext || {});
        const bs = this.entryTransferSize(b, this.activeSyncContext || {});
        if (as !== bs) {
          return as - bs;
        }
      }
      return a.path.localeCompare(b.path);
    });
  }

  mobileResourcePriority(entry) {
    const lower = String(entry.path || "").toLowerCase();
    if (lower.endsWith(".md")) return 0;
    if (/\.(txt|json|css|js|canvas)$/.test(lower)) return 1;
    if (isLargeBinaryPath(lower)) return 3;
    return 2;
  }

  syncStageForEntry(entry) {
    if (!entry || entry.action === "skip" || entry.action === "adopt") return 0;
    if (entry.action === "deleteLocal" || entry.action === "deleteRemote") return 4;
    if (entry.action === "conflict") return 3;
    return this.mobileResourcePriority(entry) >= 3 ? 2 : 1;
  }

  syncStageName(stage) {
    return ["Index", "Notes", "Attachments", "Conflicts", "Deletes"][stage] || "Sync";
  }

  entryTransferSize(entry, context) {
    const localItem = context.local && context.local[entry.path];
    const remoteItem = context.remote && context.remote[entry.path];
    return Math.max(Number(localItem && localItem.size || 0), Number(remoteItem && remoteItem.size || 0));
  }

  async executeEntry(entry, context, nextSnapshot, stats, remoteDeleted, remoteMutations, reviewItems, runId = "") {
    const path = entry.path;
    if (isExternalFilePath(path) || isExternalFilePath(entry.fromPath)) {
      throw new Error("External file path cannot be synced; manual review required.");
    }
    const localItem = context.local[path];
    const remoteItem = context.remote[path];
    if (entry.action === "skip") {
      if (entry.reason === "missing on both sides") {
        delete nextSnapshot[path];
      }
      stats.skip++;
      return;
    }
    if (entry.action === "adopt") {
      nextSnapshot[path] = this.snapshotFrom(localItem, remoteItem);
      stats.adopt++;
      return;
    }
    const canVerifyContentCheaply = Math.max(
      Number(localItem && localItem.size || 0),
      Number(remoteItem && remoteItem.size || 0)
    ) <= LOCAL_HASH_MAX_BYTES;
    if (canVerifyContentCheaply &&
        (entry.action === "upload" || entry.action === "download" || entry.action === "conflict") &&
        await this.hasSameContent(path, localItem, remoteItem)) {
      const currentLocal = await this.localInfoByPath(path);
      nextSnapshot[path] = this.snapshotFrom(currentLocal, remoteItem);
      stats.adopt++;
      return;
    }
    if (entry.action === "upload") {
      await this.assertLocalUnchangedSincePlan(path, localItem);
      let remoteToUpdate = remoteItem;
      if (remoteItem) {
        remoteToUpdate = await this.assertRemoteUnchangedSincePlan(path, remoteItem, { force: true });
      }
      const uploadStartLocal = await this.localInfoByPath(path);
      const uploaded = await this.uploadLocalFile(path, context.rootFolderId, remoteToUpdate, {
        adoptIfContentMatches: Boolean(
          remoteToUpdate &&
          remoteToUpdate.md5Checksum &&
          Number(remoteToUpdate.size || 0) === Number(localItem && localItem.size || 0)
        ),
        duplicateGuard: this.shouldUseDuplicateGuard(context, entry, remoteToUpdate),
        duplicateGuardRefresh: this.shouldRefreshDuplicateGuardPreflight(),
        duplicateGuardExactName: this.shouldUseExactNameDuplicateGuard(context, entry, remoteToUpdate),
        reservedRemoteId: this.reservedRemoteIdForOperation(runId, path),
        operationId: this.operationIdForPath(runId, path),
        runId,
        resumeSessionUrl: this.resumableStateForOperation(runId, path).uploadSessionUrl,
        resumeUploadedBytes: this.resumableStateForOperation(runId, path).uploadedBytes,
        onPrepared: async (prepared) => {
          await this.updateOperation(runId, entry, "in_progress", context, null, Object.assign({
            phase: "request_sent"
          }, prepared));
        },
        onChunkProgress: async (progress) => {
          await this.updateOperation(runId, entry, "in_progress", context, null, Object.assign({
            phase: "transferring"
          }, progress));
        },
        beforeRemoteCommit: remoteToUpdate
          ? async () => this.assertRemoteUnchangedSincePlan(path, remoteToUpdate, { force: true })
          : null
      });
      const localAfter = await this.localInfoByPath(path);
      if (!sameLocalStrict(uploadStartLocal, localAfter)) {
        throw this.changedDuringSyncError(
          `Local file changed while upload was running: ${path}`,
          "local",
          "remote upload completed, but local content must be replanned",
          uploaded
        );
      }
      nextSnapshot[path] = this.snapshotFrom(localAfter, uploaded);
      if (uploaded && uploaded.contentAlreadyMatched) {
        stats.adopt = Number(stats.adopt || 0) + 1;
        return;
      }
      remoteMutations[path] = uploaded;
      stats.upload++;
      return;
    }
    if (entry.action === "download") {
      await this.assertLocalUnchangedSincePlan(path, localItem);
      const currentRemote = await this.assertRemoteContentUnchangedSincePlan(path, remoteItem);
      const remoteToDownload = currentRemote || remoteItem;
      await this.downloadRemoteFile(path, remoteToDownload, { plannedLocal: localItem });
      const refreshedLocal = await this.localInfoByPath(path);
      if (!(await this.hasSameContent(path, refreshedLocal, remoteToDownload))) {
        throw this.changedDuringSyncError(`Downloaded file changed before verification completed: ${path}`, "local");
      }
      nextSnapshot[path] = this.snapshotFrom(refreshedLocal, remoteToDownload);
      stats.download++;
      return;
    }
    if (entry.action === "conflict") {
      await this.assertLocalUnchangedSincePlan(path, localItem);
      await this.assertRemoteUnchangedSincePlan(path, remoteItem, { force: true });
      if ((this.settings.conflictAction || DEFAULT_SETTINGS.conflictAction) === "manualReview") {
        reviewItems.push(this.reviewItemFrom(entry, localItem, remoteItem));
        stats.review++;
        return { unsettled: true };
      }
      this.assertSafeConflictAutoResolve(path, localItem, remoteItem);
      const resolved = await this.resolveConflict(path, localItem, remoteItem, context.rootFolderId);
      nextSnapshot[path] = resolved;
      if (resolved.remote) {
        remoteMutations[path] = resolved.remote;
      }
      stats.conflict++;
      return;
    }
    if (entry.action === "moveRemote") {
      const oldPath = entry.fromPath;
      const oldRemoteItem = context.remote[oldPath];
      await this.assertLocalUnchangedSincePlan(path, localItem);
      const currentRemote = await this.assertRemoteUnchangedSincePlan(oldPath, oldRemoteItem, { force: true });
      const movedRemote = await this.moveRemoteFile(oldPath, path, currentRemote || oldRemoteItem, context.rootFolderId);
      const currentLocal = await this.localInfoByPath(path);
      delete nextSnapshot[oldPath];
      nextSnapshot[path] = this.snapshotFrom(currentLocal, movedRemote);
      remoteMutations[oldPath] = null;
      remoteMutations[path] = movedRemote;
      stats.moveRemote++;
      return;
    }
    if (entry.action === "deleteLocal") {
      await this.assertLocalUnchangedSincePlan(path, localItem, true);
      await this.assertRemoteUnchangedSincePlan(path, remoteItem, { force: true });
      await this.deleteLocal(path);
      delete nextSnapshot[path];
      stats.deleteLocal++;
      return;
    }
    if (entry.action === "deleteRemote") {
      await this.assertLocalUnchangedSincePlan(path, localItem);
      const deletedRemote = await this.assertRemoteContentUnchangedSincePlan(path, remoteItem, { force: true });
      if (!deletedRemote) {
        throw this.changedDuringSyncError(`Google Drive file disappeared before delete: ${path}`, "remote", "delete was not applied", null);
      }
      await this.trashRemote(deletedRemote.id);
      delete nextSnapshot[path];
      remoteMutations[path] = null;
      remoteDeleted[path] = this.remoteDeleteTombstone(deletedRemote || remoteItem);
      stats.deleteRemote++;
      return;
    }
  }

  assertSafeConflictAutoResolve(path, localItem, remoteItem) {
    const size = Math.max(
      localItem && localItem.size ? localItem.size : 0,
      remoteItem && remoteItem.size ? remoteItem.size : 0
    );
    if (size >= LARGE_BINARY_CONFLICT_BYTES && isLargeBinaryPath(path)) {
      const error = new Error(`Large binary conflict skipped for manual review: ${path} (${formatBytes(size)})`);
      error.code = "DRIVEBRIDGE_SAFE_CONFLICT_SKIP";
      error.side = "conflict";
      throw error;
    }
  }

  async resolveConflict(path, localItem, remoteItem, rootFolderId) {
    const action = this.settings.conflictAction || DEFAULT_SETTINGS.conflictAction;
    if (action === "keepLocalWithBackup") {
      await this.writeConflictCopy(path, remoteItem);
      const uploaded = await this.uploadLocalFile(path, rootFolderId, remoteItem);
      return this.snapshotFrom(localItem, uploaded);
    }
    if (action === "keepRemoteWithBackup") {
      await this.renameLocalToConflict(path);
      await this.downloadRemoteFile(path, remoteItem);
      const refreshedLocal = await this.localInfoByPath(path);
      return this.snapshotFrom(refreshedLocal, remoteItem);
    }
    if (action === "keepBothLocalWins") {
      await this.writeConflictCopy(path, remoteItem);
      const uploaded = await this.uploadLocalFile(path, rootFolderId, remoteItem);
      return this.snapshotFrom(localItem, uploaded);
    }

    const localMtime = localItem && localItem.mtime ? localItem.mtime : 0;
    const remoteMtime = remoteItem && remoteItem.modifiedTime ? new Date(remoteItem.modifiedTime).getTime() : 0;
    if (localMtime >= remoteMtime) {
      await this.writeConflictCopy(path, remoteItem);
      const uploaded = await this.uploadLocalFile(path, rootFolderId, remoteItem);
      return this.snapshotFrom(localItem, uploaded);
    }
    await this.renameLocalToConflict(path);
    await this.downloadRemoteFile(path, remoteItem);
    const refreshedLocal = await this.localInfoByPath(path);
    return this.snapshotFrom(refreshedLocal, remoteItem);
  }

  async ensureAccessToken() {
    this.requireClientId();
    if (this.settings.accessToken && Date.now() < this.settings.tokenExpiresAt) {
      return this.settings.accessToken;
    }
    if (!this.settings.refreshToken) {
      throw new Error("Authorize Google Drive first.");
    }
    const body = new URLSearchParams({
      client_id: this.settings.clientId,
      refresh_token: this.settings.refreshToken,
      grant_type: "refresh_token"
    });
    if (this.settings.clientSecret) {
      body.set("client_secret", this.settings.clientSecret);
    }
    let response;
    try {
      response = await customFetch(OAUTH_TOKEN, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body
      });
    } catch (cause) {
      throw this.driveNetworkError("POST", cause);
    }
    const data = await parseJsonResponse(response);
    this.settings.accessToken = data.access_token;
    this.settings.tokenExpiresAt = Date.now() + Math.max(0, (data.expires_in || 3600) - 60) * 1000;
    await this.saveSettings();
    return this.settings.accessToken;
  }

  requireClientId() {
    if (!this.settings.clientId.trim()) {
      throw new Error("Google OAuth Client ID is required.");
    }
  }

  async driveFetch(url, options = {}, attempt = 1) {
    await this.ensureAccessToken();
    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `Bearer ${this.settings.accessToken}`);
    const method = String(options.method || "GET").toUpperCase();
    if (["POST", "PATCH", "PUT", "DELETE"].includes(method) &&
        (url.startsWith(DRIVE_API) || url.startsWith(DRIVE_UPLOAD_API))) {
      this.assertCurrentRuntime();
    }
    const retrySafe = options.retrySafe === true || method !== "POST";
    let res;
    try {
      if (this.syncMetrics) {
        this.syncMetrics.driveRequests++;
      }
      res = await customFetch(url, Object.assign({}, options, { headers }));
    } catch (cause) {
      const retryableNetworkError = !this.isNonRetryableNetworkError(cause);
      if (retrySafe && retryableNetworkError && attempt < MAX_RETRY_ATTEMPTS) {
        if (typeof options.beforeRetry === "function") {
          await options.beforeRetry();
        }
        await sleep(this.retryDelayMs(attempt));
        return this.driveFetch(url, options, attempt + 1);
      }
      throw this.driveNetworkError(method, cause, retryableNetworkError);
    }
    if (res.status === 401 && this.settings.refreshToken && attempt === 1) {
      this.settings.tokenExpiresAt = 0;
      await this.ensureAccessToken();
      if (typeof options.beforeRetry === "function") {
        await options.beforeRetry();
      }
      return this.driveFetch(url, options, attempt + 1);
    }
    if (retrySafe && RETRYABLE_STATUS.has(res.status) && attempt < MAX_RETRY_ATTEMPTS) {
      if (typeof options.beforeRetry === "function") {
        await options.beforeRetry();
      }
      await sleep(this.retryDelayMs(attempt));
      return this.driveFetch(url, options, attempt + 1);
    }
    return res;
  }

  retryDelayMs(attempt) {
    const base = 500 * Math.pow(2, Math.max(0, attempt - 1));
    return Math.round(base * (0.8 + Math.random() * 0.4));
  }

  isNonRetryableNetworkError(error) {
    const message = String(error && error.message ? error.message : error || "");
    return /\bERR_(?:INVALID_ARGUMENT|INVALID_URL|UNSAFE_PORT)\b/i.test(message);
  }

  driveNetworkError(method, cause, retryable = !this.isNonRetryableNetworkError(cause)) {
    const error = new Error(`Google Drive network request failed (${method}): ${cause && cause.message ? cause.message : String(cause)}`);
    error.code = "DRIVEBRIDGE_NETWORK_ERROR";
    error.method = method;
    error.cause = cause;
    error.retryable = retryable;
    return error;
  }

  async ensureRootFolder() {
    if (this.settings.rootFolderId) {
      return this.settings.rootFolderId;
    }
    const name = this.settings.rootFolderName.trim() || DEFAULT_SETTINGS.rootFolderName;
    const escaped = escapeDriveQuery(name);
    const params = new URLSearchParams({
      q: `name='${escaped}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      fields: "files(id,name)",
      spaces: "drive"
    });
    const list = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?${params}`));
    if (list.files && list.files.length) {
      if (list.files.length > 1) {
        throw new Error(`Multiple Google Drive folders named "${name}" are visible. Set Root folder ID manually or rename duplicates.`);
      }
      this.settings.rootFolderId = list.files[0].id;
      this.settings.duplicateGuardRootChanged = true;
      await this.saveSettings();
      return this.settings.rootFolderId;
    }
    let created;
    try {
      created = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?fields=id,name`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          mimeType: "application/vnd.google-apps.folder"
        })
      }));
    } catch (err) {
      if (!this.isAmbiguousCreateError(err)) {
        throw err;
      }
      const reconciled = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?${params}`));
      if (!reconciled.files || reconciled.files.length !== 1) {
        throw err;
      }
      created = reconciled.files[0];
    }
    this.settings.rootFolderId = created.id;
    this.settings.duplicateGuardRootChanged = true;
    await this.saveSettings();
    return created.id;
  }

  async scanLocalVault(snapshot = {}) {
    const profile = JSON.stringify({
      excludedFolders: this.settings.excludedFolders || "",
      excludedPatterns: this.settings.excludedPatterns || "",
      obsidianSyncMode: this.settings.obsidianSyncMode || "off",
      syncMode: this.settings.syncMode || "bidirectional",
      maxFileSizeMb: Number(this.settings.maxFileSizeMb || DEFAULT_SETTINGS.maxFileSizeMb)
    });
    if (this.localScanProfile && this.localScanProfile !== profile) {
      this.localDirtyTrusted = false;
    }
    this.localScanProfile = profile;
    const dirtyVersions = Object.fromEntries(this.localDirtyPaths || []);
    const fullAuditDue = !Number(this.settings.lastLocalFullScanAt || 0) ||
      Date.now() - Number(this.settings.lastLocalFullScanAt || 0) >= LOCAL_FULL_AUDIT_INTERVAL_MS;
    if (this.localDirtyTrusted && !fullAuditDue) {
      if (this.syncMetrics) this.syncMetrics.localDirtyScans++;
      const incremental = {};
      for (const [path, value] of Object.entries(snapshot || {})) {
        if (value && value.local && !isExternalFilePath(path) && !this.isExcluded(path)) {
          incremental[path] = Object.assign({ path }, value.local);
        }
      }
      for (const path of Object.keys(dirtyVersions)) {
        if (isExternalFilePath(path) || this.isExcluded(path)) {
          delete incremental[path];
          continue;
        }
        const abstractFile = this.app && this.app.vault &&
          typeof this.app.vault.getAbstractFileByPath === "function"
          ? this.app.vault.getAbstractFileByPath(path)
          : null;
        if (abstractFile && !(abstractFile instanceof TFile)) {
          delete incremental[path];
          continue;
        }
        if (await this.localPathExists(path)) {
          const previousLocal = snapshot[path] && snapshot[path].local;
          incremental[path] = await this.localInfoByPath(path, previousLocal);
        } else {
          delete incremental[path];
        }
      }
      this.lastLocalScanMeta = {
        full: false,
        dirtyVersionsScanned: dirtyVersions
      };
      return incremental;
    }
    const result = {};
    if (this.syncMetrics) this.syncMetrics.localFullScans++;
    for (const file of this.app.vault.getFiles()) {
      if (!isExternalFilePath(file.path) && !this.isExcluded(file.path)) {
        const previousLocal = snapshot[file.path] && snapshot[file.path].local;
        result[file.path] = await this.localInfo(file, previousLocal);
      }
    }
    if (this.settings.obsidianSyncMode === "safe") {
      await this.scanAdapterFolder(this.app.vault.configDir || ".obsidian", result, snapshot);
    }
    this.lastLocalScanMeta = {
      full: true,
      dirtyVersionsScanned: dirtyVersions
    };
    return result;
  }

  async scanAdapterFolder(folderPath, result, snapshot = {}) {
    if (!(await this.app.vault.adapter.exists(folderPath))) {
      return;
    }
    const listing = await this.app.vault.adapter.list(folderPath);
    for (const filePath of listing.files || []) {
      if (!isExternalFilePath(filePath) && !this.isExcluded(filePath)) {
        const previousLocal = snapshot[filePath] && snapshot[filePath].local;
        result[filePath] = await this.localInfoByPath(filePath, previousLocal);
      }
    }
    for (const childFolder of listing.folders || []) {
      if (!isExternalFilePath(childFolder) && this.shouldScanLocalFolder(childFolder)) {
        await this.scanAdapterFolder(childFolder, result, snapshot);
      }
    }
  }

  async scanRemoteVault(rootFolderId) {
    let snapshotState = null;
    let changesCacheReady = false;
    const driveChangesEnabled = this.settings.driveChangesEnabled !== false;
    if (driveChangesEnabled && this.settings.driveChangesPageToken) {
      snapshotState = await this.loadRemoteStateCache(rootFolderId);
      changesCacheReady = Boolean(snapshotState);
      if (!changesCacheReady) {
        this.settings.driveChangesPageToken = "";
        console.warn("[drivebridge-obsidian-sync] Drive Changes cache is missing or incompatible; rebuilding the remote state once.");
      }
    }
    if (!snapshotState) {
      snapshotState = await this.loadRemoteSnapshotFile(rootFolderId);
    }
    if (snapshotState && !driveChangesEnabled) {
      return snapshotState;
    }
    if (snapshotState && changesCacheReady && this.settings.driveChangesPageToken) {
      try {
        return await this.applyRemoteChanges(rootFolderId, snapshotState, this.settings.driveChangesPageToken);
      } catch (err) {
        if (!err || err.status !== 410) {
          throw err;
        }
        this.settings.driveChangesPageToken = "";
        console.warn("[drivebridge-obsidian-sync] Drive Changes token expired; rebuilding the remote state once.");
      }
    }
    const bootstrapToken = driveChangesEnabled
      ? await this.getDriveStartPageToken()
      : "";
    const result = {};
    const folders = {};
    await this.scanRemoteFolder(rootFolderId, "", result, { folderPaths: folders });
    const base = {
      files: result,
      mergeBaseFiles: snapshotState && snapshotState.files || {},
      folders,
      folderIndexComplete: true,
      deleted: snapshotState && snapshotState.deleted || {},
      snapshotAt: snapshotState && snapshotState.snapshotAt || 0,
      snapshotFileId: snapshotState && snapshotState.snapshotFileId || "",
      snapshotModifiedTime: snapshotState && snapshotState.snapshotModifiedTime || "",
      fromFullScan: true,
      snapshotMissing: !snapshotState,
      changesApplied: Boolean(snapshotState)
    };
    if (!bootstrapToken) {
      return base;
    }
    const changed = await this.applyRemoteChanges(rootFolderId, base, bootstrapToken);
    changed.fromFullScan = true;
    changed.snapshotMissing = !snapshotState;
    changed.changesApplied = true;
    return changed;
  }

  async getDriveStartPageToken() {
    const params = new URLSearchParams({ supportsAllDrives: "false" });
    const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/changes/startPageToken?${params}`));
    return data.startPageToken || "";
  }

  async applyRemoteChanges(rootFolderId, snapshotState, pageToken) {
    const files = Object.assign({}, snapshotState.files || {});
    const mergeBaseFiles = Object.assign(
      {},
      snapshotState.mergeBaseFiles || snapshotState.files || {}
    );
    const folders = Object.assign({}, snapshotState.folders || {});
    const folderIndexComplete = Boolean(snapshotState.folderIndexComplete);
    const deletedFolderPrefixes = new Set();
    let deleted = Object.assign({}, snapshotState.deleted || {});
    const idToPath = new Map(Object.entries(files)
      .filter(([, item]) => item && item.id)
      .map(([path, item]) => [item.id, path]));
    const folderPathCache = new Map([[rootFolderId, ""]]);
    let token = pageToken;
    let nextPageToken = pageToken;
    let changesApplied = false;
    let requiresFullScan = false;
    let snapshotFileId = snapshotState.snapshotFileId || "";
    let snapshotModifiedTime = snapshotState.snapshotModifiedTime || "";
    let snapshotAt = snapshotState.snapshotAt || 0;
    let snapshotMissing = Boolean(snapshotState.snapshotMissing);
    do {
      const params = new URLSearchParams({
        pageToken: token,
        pageSize: String(DRIVE_CHANGE_PAGE_SIZE),
        spaces: "drive",
        includeRemoved: "true",
        fields: "nextPageToken,newStartPageToken,changes(fileId,removed,file(id,name,mimeType,size,modifiedTime,md5Checksum,parents,trashed))"
      });
      const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/changes?${params}`));
      if (this.syncMetrics) this.syncMetrics.driveChangesPages++;
      for (const change of data.changes || []) {
        const previousPath = idToPath.get(change.fileId) || "";
        const file = change.file;
        if (change.removed || !file || file.trashed) {
          if (change.fileId === snapshotFileId) {
            snapshotMissing = true;
            snapshotFileId = "";
            snapshotModifiedTime = "";
            snapshotAt = 0;
            changesApplied = true;
            continue;
          }
          if (previousPath) {
            const previous = files[previousPath];
            delete files[previousPath];
            idToPath.delete(change.fileId);
            deleted[previousPath] = this.remoteDeleteTombstone(previous);
            changesApplied = true;
          } else if (folders[change.fileId]) {
            deletedFolderPrefixes.add(folders[change.fileId]);
            delete folders[change.fileId];
            requiresFullScan = true;
          } else {
            // Removed items do not include enough metadata to distinguish an
            // unknown file from a folder. A full scan is the only safe way to
            // discover folder trash/move-out and all affected descendants.
            requiresFullScan = true;
          }
          continue;
        }
        if (file.mimeType === "application/vnd.google-apps.folder") {
          assertSafeRemoteName(file.name);
          const previousFolderPath = folders[file.id] || "";
          const resolvedFolderPath = await this.resolveChangedDriveFilePath(
            file,
            rootFolderId,
            folderPathCache,
            true
          );
          if (previousFolderPath && previousFolderPath !== resolvedFolderPath) {
            deletedFolderPrefixes.add(previousFolderPath);
          }
          if (resolvedFolderPath) {
            folders[file.id] = resolvedFolderPath;
          } else {
            delete folders[file.id];
          }
          if (previousFolderPath || resolvedFolderPath || !folderIndexComplete) {
            requiresFullScan = true;
          }
          continue;
        }
        if (file.mimeType && file.mimeType.startsWith("application/vnd.google-apps.")) {
          continue;
        }
        assertSafeRemoteName(file.name);
        if (file.name === REMOTE_SNAPSHOT_FILE && file.parents && file.parents[0] === rootFolderId) {
          const validatedSnapshot = await this.loadRemoteSnapshotById(file.id, file.modifiedTime || "");
          snapshotFileId = file.id;
          snapshotModifiedTime = file.modifiedTime || "";
          snapshotAt = validatedSnapshot.snapshotAt ||
            Date.parse(file.modifiedTime || "") ||
            0;
          snapshotMissing = false;
          continue;
        }
        const resolvedPath = await this.resolveChangedDriveFilePath(file, rootFolderId, folderPathCache);
        if (previousPath && previousPath !== resolvedPath) {
          const previous = files[previousPath];
          delete files[previousPath];
          idToPath.delete(file.id);
          deleted[previousPath] = this.remoteDeleteTombstone(previous);
          changesApplied = true;
        }
        if (!resolvedPath || this.isExcluded(resolvedPath)) {
          if (previousPath) {
            delete files[previousPath];
            idToPath.delete(file.id);
            changesApplied = true;
          }
          continue;
        }
        if (files[resolvedPath] && files[resolvedPath].id !== file.id) {
          throw new Error(`Duplicate Google Drive path "${resolvedPath}" detected by the Changes API. Run duplicate Repair before syncing.`);
        }
        files[resolvedPath] = remoteInfo(resolvedPath, file);
        idToPath.set(file.id, resolvedPath);
        delete deleted[resolvedPath];
        changesApplied = true;
      }
      token = data.nextPageToken || "";
      nextPageToken = data.newStartPageToken || data.nextPageToken || nextPageToken;
    } while (token);

    if (requiresFullScan) {
      const rescanned = {};
      const rescannedFolders = {};
      await this.scanRemoteFolder(rootFolderId, "", rescanned, { folderPaths: rescannedFolders });
      const fullScanDeleted = {};
      const deletedPrefixes = Array.from(deletedFolderPrefixes);
      for (const [path, previous] of Object.entries(snapshotState.files || {})) {
        const hasDeletionProof = deletedPrefixes.some((prefix) => {
          return path === prefix || path.startsWith(`${prefix}/`);
        });
        if (hasDeletionProof && !rescanned[path]) {
          fullScanDeleted[path] = this.remoteDeleteTombstone(previous);
        }
      }
      deleted = this.mergeRemoteDeleteTombstones(deleted, fullScanDeleted, rescanned);
      return Object.assign({}, snapshotState, {
        files: rescanned,
        mergeBaseFiles,
        folders: rescannedFolders,
        folderIndexComplete: true,
        deleted,
        snapshotFileId,
        snapshotModifiedTime,
        snapshotAt,
        snapshotMissing,
        changesApplied: true,
        nextPageToken
      });
    }
    return Object.assign({}, snapshotState, {
      files,
      mergeBaseFiles,
      folders,
      folderIndexComplete,
      deleted,
      snapshotFileId,
      snapshotModifiedTime,
      snapshotAt,
      snapshotMissing,
      changesApplied,
      nextPageToken
    });
  }

  async driveItemBelongsToRoot(file, rootFolderId, folderPathCache) {
    return Boolean(await this.resolveChangedDriveFilePath(file, rootFolderId, folderPathCache, true));
  }

  async resolveChangedDriveFilePath(file, rootFolderId, folderPathCache, folderOnly = false) {
    const parentId = file.parents && file.parents[0] || "";
    if (!parentId) {
      return "";
    }
    const parent = await this.resolveDriveFolderPath(parentId, rootFolderId, folderPathCache);
    if (parent === null) {
      return "";
    }
    const path = parent ? `${parent}/${file.name}` : file.name;
    return folderOnly ? path : path;
  }

  async resolveDriveFolderPath(folderId, rootFolderId, cache) {
    if (folderId === rootFolderId) {
      return "";
    }
    if (cache.has(folderId)) {
      return cache.get(folderId);
    }
    const params = new URLSearchParams({ fields: "id,name,mimeType,parents,trashed" });
    const res = await this.driveFetch(`${DRIVE_API}/files/${folderId}?${params}`);
    if (res.status === 404) {
      cache.set(folderId, null);
      return null;
    }
    const folder = await parseJsonResponse(res);
    if (folder.trashed || folder.mimeType !== "application/vnd.google-apps.folder") {
      cache.set(folderId, null);
      return null;
    }
    assertSafeRemoteName(folder.name);
    const parentId = folder.parents && folder.parents[0] || "";
    if (!parentId) {
      cache.set(folderId, null);
      return null;
    }
    const parentPathValue = await this.resolveDriveFolderPath(parentId, rootFolderId, cache);
    if (parentPathValue === null) {
      cache.set(folderId, null);
      return null;
    }
    const value = parentPathValue ? `${parentPathValue}/${folder.name}` : folder.name;
    cache.set(folderId, value);
    return value;
  }

  async loadRemoteSnapshotFile(rootFolderId) {
    try {
      const params = new URLSearchParams({
        q: `'${rootFolderId}' in parents and name='${REMOTE_SNAPSHOT_FILE}' and trashed=false`,
        fields: "files(id,modifiedTime)",
        orderBy: "modifiedTime desc",
        spaces: "drive"
      });
      const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?${params}`));
      if (data.files && data.files.length > 0) {
        const snapId = data.files[0].id;
        const res = await this.driveFetch(`${DRIVE_API}/files/${snapId}?alt=media`);
        if (res.ok) {
          const content = await res.text();
          const parsed = JSON.parse(content);
          await this.validateRemoteSnapshotProtocol(parsed);
          this.settings.lastRemoteSnapshotAt = Date.parse(data.files[0].modifiedTime || "") || Date.now();
          const normalized = normalizeRemoteState(parsed);
          normalized.snapshotAt = Date.parse(parsed && parsed.generatedAt || "") ||
            Date.parse(data.files[0].modifiedTime || "") ||
            0;
          normalized.snapshotFileId = snapId;
          normalized.snapshotModifiedTime = data.files[0].modifiedTime || "";
          normalized.snapshotCommitId = parsed && parsed.commitId || "";
          normalized.fromFullScan = false;
          normalized.snapshotMissing = false;
          return normalized;
        }
      }
    } catch (err) {
      if (err && (err.code === "DRIVEBRIDGE_REMOTE_SNAPSHOT_VERSION" ||
          err.code === "DRIVEBRIDGE_REMOTE_SNAPSHOT_DOWNGRADE")) {
        throw err;
      }
      console.warn(`[drivebridge-obsidian-sync] Failed to load ${REMOTE_SNAPSHOT_FILE}, falling back to full scan`, err);
    }
    return null;
  }

  async loadRemoteStateCache(rootFolderId) {
    try {
      const value = await this.loadPluginDataJsonWithBackup(
        REMOTE_STATE_CACHE_FILE,
        REMOTE_STATE_CACHE_BACKUP_FILE,
        null,
        validateRemoteStateCache,
        "Drive changes will fall back to the shared remote snapshot."
      );
      return value && value.rootFolderId === rootFolderId ? value : null;
    } catch (err) {
      console.warn("[drivebridge-obsidian-sync] local remote-state cache could not be loaded; using the shared remote snapshot", err);
      return null;
    }
  }

  async saveRemoteStateCache(rootFolderId, remoteSnapshotResult, folders = {}, folderIndexComplete = false) {
    if (this.settings.driveChangesEnabled === false) {
      return null;
    }
    if (!remoteSnapshotResult || !remoteSnapshotResult.files || !remoteSnapshotResult.deleted) {
      throw new Error("Remote snapshot commit did not return a cacheable state.");
    }
    const modifiedTime = remoteSnapshotResult.modifiedTime || "";
    const value = {
      version: 2,
      rootFolderId,
      generatedAt: new Date().toISOString(),
      snapshotAt: Date.parse(modifiedTime) || Number(remoteSnapshotResult.snapshotAt || 0) || Date.now(),
      snapshotFileId: remoteSnapshotResult.fileId || "",
      snapshotModifiedTime: modifiedTime,
      files: remoteSnapshotResult.files,
      deleted: remoteSnapshotResult.deleted,
      folders,
      folderIndexComplete: Boolean(folderIndexComplete)
    };
    validateRemoteStateCache(value);
    await this.writePluginDataFileAtomic(
      REMOTE_STATE_CACHE_FILE,
      REMOTE_STATE_CACHE_BACKUP_FILE,
      JSON.stringify(value)
    );
  }

  shouldSaveRemoteStateCache(context, remoteSnapshotResult) {
    if (this.settings.driveChangesEnabled === false) {
      return false;
    }
    return Boolean(
      context && (
        context.remoteSnapshotFromFullScan ||
        context.remoteSnapshotMissing ||
        context.remoteChangesApplied
      ) ||
      remoteSnapshotResult && remoteSnapshotResult.written
    );
  }

  remoteSnapshotNewerThanLocalSync(context) {
    const remoteSnapshotAt = Number(context && context.remoteSnapshotAt || 0);
    const lastSyncAt = Number(this.settings.lastSyncAt || 0);
    return remoteSnapshotAt > 0 && lastSyncAt > 0 && remoteSnapshotAt > lastSyncAt + 2000;
  }

  async scanRemoteFolder(folderId, prefix, result, options = {}) {
    let pageToken = "";
    const seenNames = new Map();
    do {
      const params = new URLSearchParams({
        q: `'${folderId}' in parents and trashed=false`,
        fields: "nextPageToken,files(id,name,mimeType,size,createdTime,modifiedTime,md5Checksum,parents,appProperties)",
        pageSize: "1000",
        spaces: "drive"
      });
      if (pageToken) {
        params.set("pageToken", pageToken);
      }
      const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?${params}`));
      for (const file of data.files || []) {
        assertSafeRemoteName(file.name);
        if (file.name === REMOTE_SNAPSHOT_FILE && !prefix) {
          continue;
        }
        if (seenNames.has(file.name)) {
          const folderPath = prefix || "/";
          if (!options.continueOnDuplicate) {
            throw new Error(`Duplicate Google Drive item name "${file.name}" under "${folderPath}". Rename duplicates before syncing.`);
          }
          const previous = seenNames.get(file.name);
          let group = (options.duplicateGroups || []).find((item) => item.parentId === folderId && item.name === file.name);
          if (!group) {
            group = { parentId: folderId, name: file.name, path: prefix ? `${prefix}/${file.name}` : file.name, mimeType: file.mimeType, candidates: [previous] };
            options.duplicateGroups.push(group);
          }
          group.candidates.push(file);
          continue;
        }
        seenNames.set(file.name, file);
        const path = prefix ? `${prefix}/${file.name}` : file.name;
        if (file.mimeType === "application/vnd.google-apps.folder") {
          if (options.folderPaths && typeof options.folderPaths === "object") {
            options.folderPaths[file.id] = path;
          }
          if (this.shouldScanRemoteFolder(path)) {
            await this.scanRemoteFolder(file.id, path, result, options);
          }
        } else if (!file.mimeType.startsWith("application/vnd.google-apps.")) {
          if (this.isExcluded(path)) {
            continue;
          }
          if (result[path]) {
            throw new Error(`Duplicate Google Drive path "${path}". Rename duplicates before syncing.`);
          }
          result[path] = remoteInfo(path, Object.assign({}, file, { parentId: folderId }));
        }
      }
      pageToken = data.nextPageToken || "";
    } while (pageToken);
  }

  async uploadLocalFile(path, rootFolderId, existingRemote, options = {}) {
    const abstractFile = this.app && this.app.vault &&
      typeof this.app.vault.getAbstractFileByPath === "function"
      ? this.app.vault.getAbstractFileByPath(path)
      : null;
    if (abstractFile && !(abstractFile instanceof TFile)) {
      throw new Error(`Local path is not a file: ${path}`);
    }
    if (!(await this.localPathExists(path))) {
      throw new Error(`Local file not found: ${path}`);
    }
    const localItem = await this.localStatInfoByPath(path);
    const data = await this.readLocalBinary(path);
    if (existingRemote && !options.beforeRemoteCommit) {
      options = Object.assign({}, options, {
        beforeRemoteCommit: async () => this.assertRemoteUnchangedSincePlan(path, existingRemote, { force: true })
      });
    }
    if (existingRemote && options.adoptIfContentMatches && existingRemote.md5Checksum &&
        Number(existingRemote.size || 0) === Number(data.byteLength || 0) &&
        md5Hex(data).toLowerCase() === String(existingRemote.md5Checksum).toLowerCase()) {
      const verifiedRemote = await options.beforeRemoteCommit();
      return Object.assign({}, verifiedRemote || existingRemote, { contentAlreadyMatched: true });
    }
    const parentId = await this.ensureRemoteParent(path, rootFolderId);
    const metadata = { name: basename(path) };
    if (!existingRemote) {
      if (options.duplicateGuard) {
        if (options.duplicateGuardExactName) {
          await this.ensureNoExactRemoteNameCollision(parentId, metadata.name, parentPath(path));
        } else {
          await this.ensureNoRemoteNameCollision(parentId, metadata.name, parentPath(path), {
            refresh: Boolean(options.duplicateGuardRefresh)
          });
        }
      }
      metadata.parents = [parentId];
      if (options.reservedRemoteId) {
        metadata.id = options.reservedRemoteId;
      }
      if (options.operationId) {
        metadata.appProperties = this.provenanceProperties(options.operationId || "", options.runId || "");
      }
    }
    if (options.onPrepared) {
      await options.onPrepared({
        reservedRemoteId: options.reservedRemoteId || "",
        expectedName: metadata.name,
        expectedParentId: parentId,
        expectedSize: Number(localItem.size || 0)
      });
    }
    const useResumable = data.byteLength > 0 && (
      data.byteLength >= RESUMABLE_UPLOAD_THRESHOLD_BYTES ||
      (this.isMobileRuntime() && this.settings.mobileLightweightMode !== false)
    );
    const request = async () => {
      if (useResumable) {
        return this.uploadResumableFile(path, existingRemote, metadata, data, options);
      }
      const boundary = `drivebridge-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const body = makeMultipartBody(boundary, metadata, data, getMimeType(path));
      const url = existingRemote
        ? `${DRIVE_UPLOAD_API}/files/${existingRemote.id}?uploadType=multipart&fields=id,name,size,modifiedTime,md5Checksum`
        : `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,size,modifiedTime,md5Checksum`;
      if (existingRemote && options.beforeRemoteCommit) {
        await options.beforeRemoteCommit();
      }
      return parseJsonResponse(await this.driveFetch(url, {
        method: existingRemote ? "PATCH" : "POST",
        headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
        body,
        beforeRetry: existingRemote ? options.beforeRemoteCommit : undefined
      }));
    };
    let uploaded;
    try {
      uploaded = await request();
    } catch (err) {
      if (existingRemote || !options.reservedRemoteId || !this.isAmbiguousCreateError(err)) {
        throw err;
      }
      const expectedMd5 = md5Hex(data);
      uploaded = await this.reconcileReservedUpload(path, options.reservedRemoteId, {
        name: metadata.name,
        parentId,
        size: Number(localItem.size || 0),
        md5Checksum: expectedMd5
      });
      if (!uploaded && (
        (err.code === "DRIVEBRIDGE_NETWORK_ERROR" && err.retryable !== false) ||
        RETRYABLE_STATUS.has(err.status)
      )) {
        try {
          uploaded = await request();
        } catch (retryError) {
          if (!this.isAmbiguousCreateError(retryError)) {
            throw retryError;
          }
          uploaded = await this.reconcileReservedUpload(path, options.reservedRemoteId, {
            name: metadata.name,
            parentId,
            size: Number(localItem.size || 0),
            md5Checksum: expectedMd5
          });
          if (!uploaded) {
            throw retryError;
          }
        }
      }
      if (!uploaded) {
        throw err;
      }
    }
    const result = {
      id: uploaded.id,
      name: uploaded.name || metadata.name,
      path,
      size: Number(uploaded.size || localItem.size),
      modifiedTime: uploaded.modifiedTime,
      md5Checksum: uploaded.md5Checksum || "",
      parentId: existingRemote && existingRemote.parentId ? existingRemote.parentId : parentId
    };
    if (!existingRemote) {
      this.rememberRemoteChild(parentId, result);
    }
    if (!existingRemote) {
      return result;
    }
    return await this.assertRemoteUnchangedSincePlan(path, result, { force: true }) || result;
  }

  async uploadResumableFile(path, existingRemote, metadata, data, options = {}) {
    const mimeType = getMimeType(path);
    const total = data.byteLength;
    let sessionUrl = options.resumeSessionUrl || "";
    let offset = Math.max(0, Number(options.resumeUploadedBytes || 0));
    if (sessionUrl) {
      try {
        const status = await this.queryResumableUpload(sessionUrl, total);
        if (status.completed) {
          return status.file;
        }
        offset = status.offset;
      } catch (err) {
        if (!err || (err.status !== 404 && err.status !== 410)) {
          throw err;
        }
        sessionUrl = "";
        offset = 0;
      }
    }
    if (!sessionUrl) {
      const url = existingRemote
        ? `${DRIVE_UPLOAD_API}/files/${existingRemote.id}?uploadType=resumable&fields=id,name,size,modifiedTime,md5Checksum`
        : `${DRIVE_UPLOAD_API}/files?uploadType=resumable&fields=id,name,size,modifiedTime,md5Checksum`;
      const res = await this.driveFetch(url, {
        method: existingRemote ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
          "X-Upload-Content-Type": mimeType,
          "X-Upload-Content-Length": String(total)
        },
        body: JSON.stringify(metadata)
      });
      if (!res.ok) {
        await parseJsonResponse(res);
      }
      sessionUrl = res.headers.get("Location") || res.headers.get("location") || "";
      if (!sessionUrl) {
        throw new Error(`Google Drive resumable upload did not return a session URL for ${path}.`);
      }
      if (options.onChunkProgress) {
        await options.onChunkProgress({ uploadSessionUrl: sessionUrl, uploadedBytes: 0, totalBytes: total });
      }
    }

    while (offset < total) {
      await this.waitForForegroundBeforeLargeTransfer(path);
      const endExclusive = Math.min(total, offset + this.transferChunkBytes());
      const chunk = new Uint8Array(data, offset, endExclusive - offset);
      if (existingRemote && endExclusive === total && options.beforeRemoteCommit) {
        await options.beforeRemoteCommit();
      }
      const res = await this.driveFetch(sessionUrl, {
        method: "PUT",
        headers: {
          "Content-Type": mimeType,
          "Content-Range": `bytes ${offset}-${endExclusive - 1}/${total}`
        },
        body: chunk,
        beforeRetry: existingRemote && endExclusive === total
          ? options.beforeRemoteCommit
          : undefined
      });
      if (res.status === 308) {
        offset = resumableNextOffset(res.headers.get("Range"), endExclusive);
      } else if (res.ok) {
        const uploaded = await parseJsonResponse(res);
        if (options.onChunkProgress) {
          await options.onChunkProgress({ uploadSessionUrl: sessionUrl, uploadedBytes: total, totalBytes: total });
        }
        return uploaded;
      } else {
        await parseJsonResponse(res);
      }
      if (options.onChunkProgress) {
        await options.onChunkProgress({ uploadSessionUrl: sessionUrl, uploadedBytes: offset, totalBytes: total });
      }
      this.updateTransferProgress("Upload", path, offset, total);
      await sleep(0);
    }
    throw new Error(`Google Drive resumable upload ended without metadata for ${path}.`);
  }

  async queryResumableUpload(sessionUrl, total) {
    const res = await this.driveFetch(sessionUrl, {
      method: "PUT",
      headers: {
        "Content-Range": `bytes */${total}`
      }
    });
    if (res.status === 308) {
      return { completed: false, offset: resumableNextOffset(res.headers.get("Range"), 0) };
    }
    if (res.ok) {
      return { completed: true, file: await parseJsonResponse(res) };
    }
    await parseJsonResponse(res);
    return { completed: false, offset: 0 };
  }

  isAmbiguousCreateError(err) {
    return Boolean(err && (
      (err.code === "DRIVEBRIDGE_NETWORK_ERROR" && err.retryable !== false) ||
      err.status === 409 ||
      RETRYABLE_STATUS.has(err.status)
    ));
  }

  async reconcileReservedUpload(path, reservedRemoteId, expected) {
    const remote = await this.remoteInfoById(path, reservedRemoteId);
    if (!remote) {
      return null;
    }
    const matches = remote.name === expected.name &&
      remote.parentId === expected.parentId &&
      Number(remote.size || 0) === Number(expected.size || 0) &&
      Boolean(remote.md5Checksum) &&
      remote.md5Checksum.toLowerCase() === expected.md5Checksum.toLowerCase();
    if (!matches) {
      const error = new Error(`Reserved Google Drive ID exists but does not match the planned upload: ${path}`);
      error.code = "DRIVEBRIDGE_RESERVED_ID_MISMATCH";
      throw error;
    }
    return remote;
  }

  async reserveDriveIds(count) {
    const ids = [];
    let remaining = Math.max(0, Number(count) || 0);
    while (remaining > 0) {
      const batchSize = Math.min(DRIVE_ID_BATCH_SIZE, remaining);
      const params = new URLSearchParams({
        count: String(batchSize),
        space: "drive",
        type: "files"
      });
      const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files/generateIds?${params}`));
      if (this.syncMetrics) {
        this.syncMetrics.idReservationRequests++;
      }
      if (!Array.isArray(data.ids) || data.ids.length !== batchSize) {
        throw new Error(`Google Drive returned ${Array.isArray(data.ids) ? data.ids.length : 0} reserved IDs; expected ${batchSize}.`);
      }
      ids.push(...data.ids);
      remaining -= batchSize;
    }
    return ids;
  }

  async ensureNoExactRemoteNameCollision(parentId, name, folderPath) {
    const files = await this.remoteFilesByExactName(parentId, name);
    if (this.syncMetrics) {
      this.syncMetrics.duplicateGuardPreflightParents++;
    }
    if (files.length) {
      this.rememberDuplicateGuardFolder(folderPath);
      const displayFolder = folderPath || "/";
      throw new Error(`Google Drive item "${name}" already exists under "${displayFolder}". Rename duplicates or rebuild after cleanup before uploading.`);
    }
  }

  async remoteFilesByExactName(parentId, name) {
    const files = [];
    let pageToken = "";
    do {
      const params = new URLSearchParams({
        q: `'${parentId}' in parents and name='${escapeDriveQuery(name)}' and trashed=false`,
        fields: "nextPageToken,files(id,name,size,createdTime,modifiedTime,md5Checksum,parents,mimeType)",
        pageSize: "1000",
        spaces: "drive"
      });
      if (pageToken) {
        params.set("pageToken", pageToken);
      }
      const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?${params}`));
      for (const file of data.files || []) {
        assertSafeRemoteName(file.name);
        files.push(Object.assign({}, file, {
          parentId: file.parents && file.parents[0] ? file.parents[0] : parentId
        }));
      }
      pageToken = data.nextPageToken || "";
    } while (pageToken);
    return files;
  }

  async ensureNoRemoteNameCollision(parentId, name, folderPath, options = {}) {
    const names = await this.remoteChildNames(parentId, folderPath, options);
    if (names.has(name)) {
      this.rememberDuplicateGuardFolder(folderPath);
      const displayFolder = folderPath || "/";
      throw new Error(`Google Drive item "${name}" already exists under "${displayFolder}". Rename duplicates or rebuild after cleanup before uploading.`);
    }
  }

  async remoteChildNames(parentId, folderPath, options = {}) {
    const children = await this.remoteChildren(parentId, folderPath, Object.assign({}, options, {
      purpose: "preflight"
    }));
    const names = new Set();
    for (const file of children) {
      if (names.has(file.name)) {
        this.rememberDuplicateGuardFolder(folderPath);
        const displayFolder = folderPath || "/";
        throw new Error(`Duplicate Google Drive item name "${file.name}" under "${displayFolder}". Rename duplicates before syncing.`);
      }
      names.add(file.name);
    }
    return names;
  }

  async remoteChildren(parentId, folderPath, options = {}) {
    if (!this.remoteChildCache) {
      this.remoteChildCache = new Map();
    }
    if (!options.refresh && this.remoteChildCache.has(parentId)) {
      return this.remoteChildCache.get(parentId);
    }
    const children = [];
    let pageToken = "";
    do {
      const params = new URLSearchParams({
        q: `'${parentId}' in parents and trashed=false`,
        fields: "nextPageToken,files(id,name,size,createdTime,modifiedTime,md5Checksum,parents,mimeType)",
        pageSize: "1000",
        spaces: "drive"
      });
      if (pageToken) {
        params.set("pageToken", pageToken);
      }
      const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?${params}`));
      for (const file of data.files || []) {
        assertSafeRemoteName(file.name);
        if (file.name === REMOTE_SNAPSHOT_FILE && !folderPath) {
          continue;
        }
        children.push(Object.assign({}, file, {
          parentId: file.parents && file.parents[0] ? file.parents[0] : parentId
        }));
      }
      pageToken = data.nextPageToken || "";
    } while (pageToken);
    this.remoteChildCache.set(parentId, children);
    if (options.purpose === "preflight" && this.syncMetrics) {
      this.syncMetrics.duplicateGuardPreflightParents++;
    }
    return children;
  }

  rememberRemoteChild(parentId, remoteItem) {
    if (!this.remoteChildCache || !this.remoteChildCache.has(parentId) || !remoteItem) {
      return;
    }
    const children = this.remoteChildCache.get(parentId).filter((file) => file.id !== remoteItem.id);
    children.push(Object.assign({}, remoteItem, {
      name: remoteItem.name || basename(remoteItem.path || ""),
      parentId
    }));
    this.remoteChildCache.set(parentId, children);
  }

  async verifyCreatedUploadDuplicates(context, entries, nextSnapshot, remoteMutations, runId = "") {
    const mode = this.settings.duplicateGuardMode || DEFAULT_SETTINGS.duplicateGuardMode;
    if (mode === "off") {
      return;
    }
    const groups = new Map();
    for (const entry of entries || []) {
      const uploaded = entry && entry.action === "upload" && !context.remote[entry.path]
        ? remoteMutations[entry.path]
        : null;
      if (!uploaded || !uploaded.id || !uploaded.parentId) {
        continue;
      }
      if (!groups.has(uploaded.parentId)) {
        groups.set(uploaded.parentId, []);
      }
      groups.get(uploaded.parentId).push({ entry, uploaded });
    }
    for (const [parentId, uploads] of groups.entries()) {
      const folderPath = parentPath(uploads[0].entry.path);
      if (this.syncMetrics) {
        this.syncMetrics.duplicateGuardPostflightParents++;
      }
      const exactNamePostflight = mode === "auto" && uploads.length === 1;
      let children = exactNamePostflight
        ? await this.remoteFilesByExactName(parentId, basename(uploads[0].entry.path))
        : await this.remoteChildren(parentId, folderPath, { refresh: true, purpose: "postflight" });
      for (const record of uploads) {
        let matches = this.remoteFilesWithName(children, basename(record.entry.path));
        if (!matches.length) {
          await sleep(250);
          children = exactNamePostflight
            ? await this.remoteFilesByExactName(parentId, basename(record.entry.path))
            : await this.remoteChildren(parentId, folderPath, { refresh: true, purpose: "postflight_visibility_retry" });
          matches = this.remoteFilesWithName(children, basename(record.entry.path));
          if (!matches.length) {
            const error = new Error(`The new Google Drive item "${basename(record.entry.path)}" was not visible during duplicate verification. The snapshot was not committed; use Recovery to reverify reserved ID ${record.uploaded.id}.`);
            error.code = "DRIVEBRIDGE_DUPLICATE_POSTFLIGHT_INCONCLUSIVE";
            throw error;
          }
        }
        if (matches.length === 1 && matches[0].id === record.uploaded.id) {
          continue;
        }
        matches = matches.map((file) => file.id === record.uploaded.id
          ? Object.assign({}, file, record.uploaded)
          : file);
        if (!matches.some((file) => file.id === record.uploaded.id)) {
          matches = matches.concat([record.uploaded]);
        }
        const reconciliation = await this.reconcileCreatedUploadDuplicate(
          record.entry.path,
          record.uploaded,
          matches,
          parentId,
          context,
          nextSnapshot,
          remoteMutations,
          runId
        );
        if (reconciliation === "wait") {
          await sleep(250);
          children = exactNamePostflight
            ? await this.remoteFilesByExactName(parentId, basename(record.entry.path))
            : await this.remoteChildren(parentId, folderPath, { refresh: true, purpose: "postflight_retry" });
          matches = this.remoteFilesWithName(children, basename(record.entry.path));
          if (matches.length === 1 && matches[0].id === record.uploaded.id) {
            continue;
          }
          matches = matches.map((file) => file.id === record.uploaded.id
            ? Object.assign({}, file, record.uploaded)
            : file);
          if (!matches.some((file) => file.id === record.uploaded.id)) {
            matches = matches.concat([record.uploaded]);
          }
          await this.reconcileCreatedUploadDuplicate(
            record.entry.path,
            record.uploaded,
            matches,
            parentId,
            context,
            nextSnapshot,
            remoteMutations,
            runId,
            { allowWait: false }
          );
        }
      }
    }
  }

  remoteFilesWithName(children, name) {
    return (children || []).filter((file) => file.name === name);
  }

  async reconcileCreatedUploadDuplicate(path, uploaded, matches, parentId, context, nextSnapshot, remoteMutations, runId, options = {}) {
    const uploadedFile = matches.find((file) => file.id === uploaded.id);
    const canonical = matches.slice().sort(compareRemoteCreationOrder)[0];
    const allSameContent = matches.every((file) => sameDriveContentExact(canonical, file));
    if (uploadedFile && matches.length === 2 && allSameContent && canonical.id !== uploaded.id) {
      await this.trashRemote(uploaded.id);
      this.forgetRemoteChild(parentId, uploaded.id);
      const canonicalRemote = remoteInfo(path, Object.assign({}, canonical, { parentId }));
      remoteMutations[path] = canonicalRemote;
      const localSnapshot = nextSnapshot[path] && nextSnapshot[path].local
        ? nextSnapshot[path].local
        : context.local[path];
      nextSnapshot[path] = this.snapshotFrom(localSnapshot, canonicalRemote);
      this.rememberDuplicateGuardFolder(parentPath(path));
      if (this.syncMetrics) {
        this.syncMetrics.duplicateGuardSelfHealed++;
      }
      await this.updateOperation(runId, { path, action: "upload" }, "done", context, null, {
        phase: "remote_verified",
        remoteResult: canonicalRemote,
        reservedRemoteId: "",
        duplicateSelfHealed: true,
        trashedRemoteId: uploaded.id
      });
      return "healed";
    }
    if (uploadedFile && allSameContent && canonical.id === uploaded.id && options.allowWait !== false) {
      return "wait";
    }
    const error = new Error(`Duplicate Google Drive item "${basename(path)}" under "${parentPath(path) || "/"}" has different content or could not be safely reconciled. No duplicate was deleted.`);
    error.code = "DRIVEBRIDGE_DUPLICATE_POSTFLIGHT";
    throw error;
  }

  forgetRemoteChild(parentId, remoteId) {
    if (!this.remoteChildCache || !this.remoteChildCache.has(parentId)) {
      return;
    }
    this.remoteChildCache.set(
      parentId,
      this.remoteChildCache.get(parentId).filter((file) => file.id !== remoteId)
    );
  }

  async moveRemoteFile(oldPath, newPath, remoteItem, rootFolderId) {
    if (!remoteItem || !remoteItem.id) {
      throw new Error(`Remote file not found for move: ${oldPath}`);
    }
    const newParentId = await this.ensureRemoteParent(newPath, rootFolderId);
    const currentRemote = await this.assertRemoteUnchangedSincePlan(oldPath, remoteItem, { force: true });
    remoteItem = currentRemote || remoteItem;
    const oldParentId = remoteItem.parentId || "";
    const params = new URLSearchParams({
      fields: "id,name,size,modifiedTime,md5Checksum,parents"
    });
    if (newParentId && newParentId !== oldParentId) {
      params.set("addParents", newParentId);
      if (oldParentId) {
        params.set("removeParents", oldParentId);
      }
    }
    const moved = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files/${remoteItem.id}?${params}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: basename(newPath) })
    }));
    const result = remoteInfo(newPath, moved);
    return await this.assertRemoteUnchangedSincePlan(newPath, result, { force: true }) || result;
  }

  async ensureRemoteParent(path, rootFolderId) {
    const parts = path.split("/").slice(0, -1);
    let parentId = rootFolderId;
    let prefix = "";
    for (const part of parts) {
      prefix = prefix ? `${prefix}/${part}` : part;
      const cacheKey = `${parentId}/${part}`;
      if (this.folderCache.has(cacheKey)) {
        parentId = this.folderCache.get(cacheKey);
        continue;
      }
      const folder = await this.findRemoteFolder(parentId, part);
      parentId = folder ? folder.id : await this.createRemoteFolder(parentId, part, {
        reservedId: this.reservedFolderIdForPrefix(prefix),
        runId: this.operationJournalCache && this.operationJournalCache.runId || "",
        operationId: this.folderOperationId(prefix)
      });
      this.folderCache.set(cacheKey, parentId);
      if (this.activeSyncContext) {
        this.activeSyncContext.remoteFolders = this.activeSyncContext.remoteFolders || {};
        this.activeSyncContext.remoteFolders[parentId] = prefix;
      }
    }
    return parentId;
  }

  folderOperationId(prefix) {
    // Drive limits each appProperties key + value to 124 UTF-8 bytes, so never embed the folder path.
    return `folder-${md5Hex(new TextEncoder().encode(prefix).buffer)}`;
  }

  async findRemoteFolder(parentId, name) {
    const params = new URLSearchParams({
      q: `'${parentId}' in parents and name='${escapeDriveQuery(name)}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      fields: "files(id,name)",
      spaces: "drive"
    });
    const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?${params}`));
    if (data.files && data.files.length > 1) {
      throw new Error(`Multiple Google Drive folders named "${name}" are visible under the same parent. Rename duplicates before syncing.`);
    }
    return data.files && data.files.length ? data.files[0] : null;
  }

  reservedFolderIdForPrefix(prefix) {
    const journal = this.operationJournalCache;
    return journal && journal.folderReservations && journal.folderReservations[prefix] || "";
  }

  async findRemoteItemsByExactName(parentId, name, mimeType = "") {
    const mimeClause = mimeType ? ` and mimeType='${escapeDriveQuery(mimeType)}'` : "";
    const params = new URLSearchParams({
      q: `'${parentId}' in parents and name='${escapeDriveQuery(name)}' and trashed=false${mimeClause}`,
      fields: "files(id,name,createdTime,size,modifiedTime,md5Checksum,parents,mimeType,appProperties)",
      spaces: "drive"
    });
    const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?${params}`));
    return data.files || [];
  }

  async findRemoteParentReadOnly(path, rootFolderId) {
    const parts = path.split("/").slice(0, -1);
    let parentId = rootFolderId;
    for (const part of parts) {
      const cacheKey = `${parentId}/${part}`;
      if (this.folderCache.has(cacheKey)) {
        parentId = this.folderCache.get(cacheKey);
        continue;
      }
      const folder = await this.findRemoteFolder(parentId, part);
      if (!folder) {
        return null;
      }
      parentId = folder.id;
      this.folderCache.set(cacheKey, parentId);
    }
    return parentId;
  }

  async findRemoteFileByExactName(path, rootFolderId) {
    const files = await this.findRemoteFileCandidates(path, rootFolderId);
    if (files.length > 1) {
      throw new Error(`Multiple Google Drive files named "${basename(path)}" exist under "${parentPath(path) || "/"}". Rename duplicates before recovery.`);
    }
    return files.length ? remoteInfo(path, files[0]) : null;
  }

  async findRemoteFileCandidates(path, rootFolderId) {
    const parentId = await this.findRemoteParentReadOnly(path, rootFolderId);
    if (!parentId) {
      return [];
    }
    const params = new URLSearchParams({
      q: `'${parentId}' in parents and name='${escapeDriveQuery(basename(path))}' and trashed=false`,
      fields: "files(id,name,size,modifiedTime,md5Checksum,parents,mimeType,trashed)",
      spaces: "drive"
    });
    const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?${params}`));
    const files = (data.files || []).filter((file) =>
      !String(file.mimeType || "").startsWith("application/vnd.google-apps.")
    );
    return files;
  }

  async createRemoteFolder(parentId, name, options = {}) {
    this.assertCurrentRuntime();
    const reservedId = options.reservedId || "";
    try {
      const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?fields=id,name`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(reservedId ? { id: reservedId } : {}),
          name,
          parents: [parentId],
          mimeType: "application/vnd.google-apps.folder",
          appProperties: this.provenanceProperties(options.operationId || "", options.runId || "")
        })
      }));
      const candidates = await this.findRemoteItemsByExactName(parentId, name, "application/vnd.google-apps.folder");
      if (candidates.length > 1) {
        throw new Error(`Folder create collision for "${name}". No folder was auto-merged; use duplicate repair.`);
      }
      return data.id;
    } catch (err) {
      if (this.isAmbiguousCreateError(err)) {
        const reconciled = await this.findRemoteFolder(parentId, name);
        if (reconciled) {
          return reconciled.id;
        }
      }
      throw err;
    }
  }

  provenanceProperties(operationId = "", runId = "") {
    return {
      drivebridgeOperationId: operationId || "",
      drivebridgeRunId: runId || "",
      drivebridgeDeviceId: this.settings.deviceId || "",
      drivebridgeProtocolVersion: "2"
    };
  }

  async downloadRemoteFile(path, remoteItem, options = {}) {
    const expectedSize = Number(remoteItem.size || 0);
    if (expectedSize >= RESUMABLE_UPLOAD_THRESHOLD_BYTES ||
        (this.isMobileRuntime() && this.settings.mobileLightweightMode !== false && expectedSize > 0)) {
      return this.downloadRemoteFileInRanges(path, remoteItem, options);
    }
    const res = await this.driveFetch(`${DRIVE_API}/files/${remoteItem.id}?alt=media`);
    if (!res.ok) {
      await parseJsonResponse(res);
    }
    const buffer = await res.arrayBuffer();
    await this.ensureLocalParent(path);
    await this.writeVerifiedDownload(path, remoteItem, buffer, options);
  }

  async downloadRemoteFileInRanges(path, remoteItem, options = {}) {
    const total = Number(remoteItem.size || 0);
    if (!total) {
      const res = await this.driveFetch(`${DRIVE_API}/files/${remoteItem.id}?alt=media`);
      if (!res.ok) await parseJsonResponse(res);
      return this.writeVerifiedDownload(path, remoteItem, await res.arrayBuffer(), options);
    }
    const assembled = new Uint8Array(total);
    let offset = 0;
    while (offset < total) {
      await this.waitForForegroundBeforeLargeTransfer(path);
      const endExclusive = Math.min(total, offset + this.downloadChunkBytes());
      const res = await this.driveFetch(`${DRIVE_API}/files/${remoteItem.id}?alt=media`, {
        headers: { Range: `bytes=${offset}-${endExclusive - 1}` }
      });
      if (!(res.status === 206 || (res.ok && offset === 0))) {
        await parseJsonResponse(res);
      }
      const chunkBuffer = await res.arrayBuffer();
      const chunk = new Uint8Array(chunkBuffer);
      if (res.status !== 206 && chunk.byteLength === total) {
        const preverifiedMd5 = remoteItem.md5Checksum ? md5Hex(chunkBuffer) : "";
        return this.writeVerifiedDownload(path, remoteItem, chunkBuffer, Object.assign({}, options, {
          preverifiedMd5
        }));
      }
      const expectedChunkLength = endExclusive - offset;
      if (res.status === 206) {
        const contentRange = responseHeader(res, "content-range");
        const parsedRange = parseContentRange(contentRange);
        const expectedContentRange = `bytes ${offset}-${endExclusive - 1}/${total}`;
        if (!parsedRange ||
            parsedRange.start !== offset ||
            parsedRange.end !== endExclusive - 1 ||
            parsedRange.total !== total) {
          throw new Error(`Google Drive Content-Range mismatch for ${path}: ${contentRange || "missing"} != ${expectedContentRange}`);
        }
      }
      if (chunk.byteLength !== expectedChunkLength) {
        throw new Error(`Google Drive range length mismatch for ${path}: ${chunk.byteLength} != ${expectedChunkLength}`);
      }
      assembled.set(chunk, offset);
      offset = endExclusive;
      this.updateTransferProgress("Download", path, offset, total);
      await sleep(0);
    }
    const buffer = assembled.buffer;
    const preverifiedMd5 = remoteItem.md5Checksum ? md5Hex(buffer) : "";
    await this.writeVerifiedDownload(path, remoteItem, buffer, Object.assign({}, options, {
      preverifiedMd5
    }));
  }

  async writeVerifiedDownload(path, remoteItem, buffer, options = {}) {
    const tempPath = this.partialDownloadPath(path);
    const replacePath = this.replaceBackupPath(path);
    if (await this.app.vault.adapter.exists(tempPath)) {
      await this.app.vault.adapter.remove(tempPath);
    }
    await this.ensureLocalParent(tempPath);
    await this.app.vault.adapter.writeBinary(tempPath, buffer);
    await this.assertDownloadedTempMatchesRemote(tempPath, remoteItem, options.preverifiedMd5 || "");

    if (Object.prototype.hasOwnProperty.call(options, "plannedLocal")) {
      await this.assertLocalUnchangedSincePlan(path, options.plannedLocal, true);
    }

    let movedExisting = false;
    if (await this.localPathExists(path)) {
      if (await this.app.vault.adapter.exists(replacePath)) {
        await this.app.vault.adapter.remove(replacePath);
      }
      await this.app.vault.adapter.rename(path, replacePath);
      movedExisting = true;
    }
    try {
      await this.app.vault.adapter.rename(tempPath, path);
      if (movedExisting && await this.app.vault.adapter.exists(replacePath)) {
        await this.app.vault.adapter.remove(replacePath);
      }
    } catch (err) {
      if (movedExisting && !(await this.localPathExists(path)) && await this.app.vault.adapter.exists(replacePath)) {
        await this.app.vault.adapter.rename(replacePath, path);
      }
      throw err;
    }
  }

  async assertDownloadedTempMatchesRemote(tempPath, remoteItem, preverifiedMd5 = "") {
    const stat = await this.app.vault.adapter.stat(tempPath);
    const expectedSize = Number(remoteItem.size || 0);
    if (expectedSize && (!stat || stat.size !== expectedSize)) {
      throw new Error(`Downloaded file size mismatch for ${tempPath}: ${stat ? stat.size : "missing"} != ${expectedSize}`);
    }
    if (remoteItem.md5Checksum) {
      const localMd5 = preverifiedMd5 || await this.localMd5ByPath(tempPath);
      if (localMd5 !== remoteItem.md5Checksum.toLowerCase()) {
        throw new Error(`Downloaded file checksum mismatch for ${tempPath}`);
      }
    }
  }

  partialDownloadPath(path) {
    return `${path}.drivebridge-partial`;
  }

  replaceBackupPath(path) {
    return `${path}.drivebridge-replace-${formatTimestamp(new Date())}-${randomId(6)}`;
  }

  async writeConflictCopy(path, remoteItem) {
    const dot = path.lastIndexOf(".");
    const stamp = `${formatTimestamp(new Date())}-${randomId(6)}`;
    const conflictPath = dot > 0
      ? `${path.slice(0, dot)}.conflict-${stamp}${path.slice(dot)}`
      : `${path}.conflict-${stamp}`;
    await this.downloadRemoteFile(conflictPath, remoteItem);
  }

  async deleteLocal(path) {
    if (this.isConfigPath(path)) {
      if (await this.app.vault.adapter.exists(path)) {
        await this.app.vault.adapter.remove(path);
      }
      return;
    }
    const file = this.app.vault.getAbstractFileByPath(path);
    if (file instanceof TFile) {
      await this.app.vault.trash(file, false);
    }
  }

  async trashRemote(fileId) {
    await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files/${fileId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trashed: true })
    }));
  }

  async renameLocalToConflict(path) {
    const dot = path.lastIndexOf(".");
    const stamp = `${formatTimestamp(new Date())}-${randomId(6)}`;
    const conflictPath = dot > 0
      ? `${path.slice(0, dot)}.conflict-${stamp}${path.slice(dot)}`
      : `${path}.conflict-${stamp}`;
    
    if (this.isConfigPath(path)) {
      await this.app.vault.adapter.rename(path, conflictPath);
    } else {
      const file = this.app.vault.getAbstractFileByPath(path);
      if (file instanceof TFile) {
        await this.app.vault.rename(file, conflictPath);
      }
    }
  }

  async uploadTextContent(filename, rootFolderId, content, existingId, options = {}) {
    const boundary = `drivebridge-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const metadata = { name: filename, mimeType: "application/json" };
    if (!existingId) {
      metadata.parents = [rootFolderId];
    }
    if (options.commitId) {
      metadata.appProperties = { drivebridgeCommitId: options.commitId };
    }
    let bodyText = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`;
    bodyText += `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${content}\r\n`;
    bodyText += `--${boundary}--\r\n`;

    const url = existingId
      ? `${DRIVE_UPLOAD_API}/files/${existingId}?uploadType=multipart&fields=id,name,modifiedTime,appProperties`
      : `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,modifiedTime,appProperties`;
    const res = await parseJsonResponse(await this.driveFetch(url, {
      method: existingId ? "PATCH" : "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body: bodyText
    }));
    return res;
  }

  async saveRemoteSnapshot(rootFolderId, currentRemote, previousDeleted = {}, newDeleted = {}, remoteSnapshotUpdates = {}, options = {}) {
    const remoteState = Object.assign({}, currentRemote || {});
    for (const [path, remote] of Object.entries(remoteSnapshotUpdates || {})) {
      if (remote) {
        remoteState[path] = remote;
      } else {
        delete remoteState[path];
      }
    }
    const deleted = this.mergeRemoteDeleteTombstones(previousDeleted, newDeleted, remoteState);
    const mergeBaseFiles = options.mergeBaseFiles || currentRemote || {};
    const mergeMutations = Object.assign(
      {},
      this.remoteSnapshotDiff(mergeBaseFiles, remoteState),
      remoteSnapshotUpdates || {}
    );
    if (!options.forceWrite &&
        canonicalJsonString(currentRemote || {}) === canonicalJsonString(remoteState) &&
        canonicalJsonString(previousDeleted || {}) === canonicalJsonString(deleted)) {
      if (this.syncMetrics) {
        this.syncMetrics.remoteSnapshotWriteSkipped++;
      }
      return {
        written: false,
        mergedConflict: false,
        fileId: options.expectedSnapshotFileId || "",
        modifiedTime: options.expectedSnapshotModifiedTime || "",
        snapshotAt: Date.parse(options.expectedSnapshotModifiedTime || "") || 0,
        files: remoteState,
        deleted
      };
    }
    return this.writeRemoteSnapshotFile(rootFolderId, remoteState, deleted, Object.assign({}, options, {
      baseFiles: mergeBaseFiles,
      mutations: mergeMutations,
      desiredDeleted: deleted
    }));
  }

  async writeRemoteSnapshotFile(rootFolderId, files, deleted = {}, options = {}) {
    const params = new URLSearchParams({
      q: `'${rootFolderId}' in parents and name='${REMOTE_SNAPSHOT_FILE}' and trashed=false`,
      fields: "files(id,modifiedTime,appProperties)",
      orderBy: "modifiedTime desc",
      spaces: "drive"
    });
    const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?${params}`));
    if (data.files && data.files.length > 1) {
      console.warn(`[drivebridge-obsidian-sync] Multiple ${REMOTE_SNAPSHOT_FILE} files exist; updating the newest visible file.`);
    }
    const existing = data.files && data.files.length ? data.files[0] : null;
    const existingId = existing ? existing.id : null;
    let mergedConflict = false;
    if (existing && options.expectedSnapshotFileId &&
        (existing.id !== options.expectedSnapshotFileId ||
         existing.modifiedTime !== options.expectedSnapshotModifiedTime)) {
      const latest = await this.loadRemoteSnapshotById(existing.id, existing.modifiedTime);
      files = this.mergeRemoteSnapshotMutationSet(options.baseFiles || {}, latest.files, options.mutations || {});
      deleted = this.mergeRemoteDeleteTombstones(latest.deleted || {}, options.desiredDeleted || deleted, files);
      mergedConflict = true;
    }
    const commitId = `${options.runId || "rebuild"}-${randomId(8)}`;
    const content = JSON.stringify({
      version: 2,
      commitId,
      generatedAt: new Date().toISOString(),
      files,
      deleted
    });
    let uploaded;
    try {
      uploaded = await this.uploadTextContent(REMOTE_SNAPSHOT_FILE, rootFolderId, content, existingId, { commitId });
    } catch (err) {
      if (!this.isAmbiguousCreateError(err)) {
        throw err;
      }
      uploaded = await this.reconcileRemoteSnapshotCommit(rootFolderId, commitId);
      if (!uploaded) {
        throw err;
      }
    }
    if (mergedConflict) {
      const verified = await this.reconcileRemoteSnapshotCommit(rootFolderId, commitId);
      if (!verified) {
        const error = new Error(`Concurrent ${REMOTE_SNAPSHOT_FILE} writer replaced the merged commit. Run Recovery to merge again.`);
        error.code = "DRIVEBRIDGE_REMOTE_SNAPSHOT_REPLACED";
        throw error;
      }
      uploaded = Object.assign({}, uploaded, verified);
    }
    this.settings.remoteSnapshotProtocolVersion = 2;
    if (this.syncMetrics) {
      this.syncMetrics.remoteSnapshotWrites++;
      if (mergedConflict) {
        this.syncMetrics.remoteSnapshotConflictMerges++;
      }
    }
    this.settings.lastRemoteSnapshotAt = Date.now();
    return {
      written: true,
      mergedConflict,
      fileId: uploaded.id || existingId || "",
      modifiedTime: uploaded.modifiedTime || "",
      commitId,
      snapshotAt: Date.parse(uploaded.modifiedTime || "") || Date.now(),
      files,
      deleted
    };
  }

  async reconcileRemoteSnapshotCommit(rootFolderId, commitId) {
    const params = new URLSearchParams({
      q: `'${rootFolderId}' in parents and name='${REMOTE_SNAPSHOT_FILE}' and trashed=false`,
      fields: "files(id,modifiedTime,appProperties)",
      orderBy: "modifiedTime desc",
      spaces: "drive"
    });
    const data = await parseJsonResponse(await this.driveFetch(`${DRIVE_API}/files?${params}`));
    for (const file of data.files || []) {
      if (file.appProperties && file.appProperties.drivebridgeCommitId === commitId) {
        return file;
      }
      try {
        const res = await this.driveFetch(`${DRIVE_API}/files/${file.id}?alt=media`);
        if (res.ok) {
          const parsed = JSON.parse(await res.text());
          if (parsed && parsed.commitId === commitId) {
            return file;
          }
        }
      } catch (readError) {
        console.warn(`[drivebridge-obsidian-sync] Could not verify ambiguous ${REMOTE_SNAPSHOT_FILE} commit`, readError);
      }
    }
    return null;
  }

  async loadRemoteSnapshotById(fileId, modifiedTime = "") {
    const res = await this.driveFetch(`${DRIVE_API}/files/${fileId}?alt=media`);
    if (!res.ok) {
      await parseJsonResponse(res);
    }
    const parsed = JSON.parse(await res.text());
    await this.validateRemoteSnapshotProtocol(parsed);
    const normalized = normalizeRemoteState(parsed);
    normalized.snapshotAt = Date.parse(parsed && parsed.generatedAt || "") ||
      Date.parse(modifiedTime || "") ||
      0;
    normalized.snapshotFileId = fileId;
    normalized.snapshotModifiedTime = modifiedTime;
    normalized.snapshotCommitId = parsed && parsed.commitId || "";
    return normalized;
  }

  async validateRemoteSnapshotProtocol(parsed) {
    const protocolVersion = Number(parsed && parsed.version || 1);
    if (protocolVersion > 2) {
      const error = new Error(`Unsupported ${REMOTE_SNAPSHOT_FILE} protocol version ${protocolVersion}. Update DriveBridge before syncing.`);
      error.code = "DRIVEBRIDGE_REMOTE_SNAPSHOT_VERSION";
      throw error;
    }
    if (Number(this.settings.remoteSnapshotProtocolVersion || 0) >= 2 && protocolVersion < 2) {
      const error = new Error(`${REMOTE_SNAPSHOT_FILE} was downgraded by an older DriveBridge device. Update all devices, then rebuild the remote snapshot.`);
      error.code = "DRIVEBRIDGE_REMOTE_SNAPSHOT_DOWNGRADE";
      throw error;
    }
    if (protocolVersion >= 2 && Number(this.settings.remoteSnapshotProtocolVersion || 0) < 2) {
      this.settings.remoteSnapshotProtocolVersion = 2;
      await this.saveSettings();
    }
  }

  mergeRemoteSnapshotMutationSet(baseFiles, latestFiles, mutations) {
    const merged = Object.assign({}, latestFiles || {});
    for (const [path, mutation] of Object.entries(mutations || {})) {
      const base = baseFiles && baseFiles[path] || null;
      const latest = latestFiles && latestFiles[path] || null;
      const latestUnchanged = (!base && !latest) ||
        (base && latest && base.id === latest.id && sameRemoteContent(base, latest));
      const alreadyApplied = mutation
        ? latest && latest.id === mutation.id && sameRemoteContent(latest, mutation)
        : !latest;
      if (!latestUnchanged && !alreadyApplied) {
        const error = new Error(`Concurrent remote snapshot change conflicts at ${path}. Recovery/manual review is required.`);
        error.code = "DRIVEBRIDGE_REMOTE_SNAPSHOT_CONFLICT";
        throw error;
      }
      if (mutation) {
        merged[path] = mutation;
      } else {
        delete merged[path];
      }
    }
    return merged;
  }

  remoteSnapshotDiff(baseFiles, desiredFiles) {
    const mutations = {};
    const paths = new Set([
      ...Object.keys(baseFiles || {}),
      ...Object.keys(desiredFiles || {})
    ]);
    for (const path of paths) {
      const base = baseFiles && baseFiles[path] || null;
      const desired = desiredFiles && desiredFiles[path] || null;
      const unchanged = (!base && !desired) ||
        (base && desired && canonicalJsonString(base) === canonicalJsonString(desired));
      if (!unchanged) {
        mutations[path] = desired;
      }
    }
    return mutations;
  }

  async ensureLocalParent(path) {
    const parts = path.split("/").slice(0, -1);
    let current = "";
    for (const part of parts) {
      current = current ? `${current}/${part}` : part;
      if (this.isConfigPath(current)) {
        if (!(await this.app.vault.adapter.exists(current))) {
          await this.app.vault.adapter.mkdir(current);
        }
        continue;
      }
      if (!this.app.vault.getAbstractFileByPath(current)) {
        await this.app.vault.createFolder(current);
      }
    }
  }

  async loadSnapshot() {
    return this.loadPluginDataJsonWithBackup(
      SNAPSHOT_FILE,
      SNAPSHOT_BACKUP_FILE,
      {},
      validateSnapshot,
      "Sync stopped without resetting history."
    );
  }

  async saveSnapshot(snapshot) {
    validateSnapshot(snapshot);
    await this.writePluginDataFileAtomic(SNAPSHOT_FILE, SNAPSHOT_BACKUP_FILE, JSON.stringify(snapshot));
  }

  async loadReviewQueue() {
    return this.loadPluginDataJsonWithBackup(
      REVIEW_QUEUE_FILE,
      REVIEW_QUEUE_BACKUP_FILE,
      { version: 1, items: [] },
      validateReviewQueue,
      "Conflict review stopped without discarding items."
    );
  }

  async saveReviewQueue(queue) {
    const normalized = { version: 1, items: Array.isArray(queue.items) ? queue.items : [] };
    await this.writePluginDataFileAtomic(REVIEW_QUEUE_FILE, REVIEW_QUEUE_BACKUP_FILE, JSON.stringify(normalized));
    this.reviewCount = normalized.items.length;
    this.clearSyncStatus();
  }

  async enqueueDuplicateRepairReviews(groups) {
    if (!groups.length) return;
    const queue = await this.loadReviewQueue();
    const byId = new Map(queue.items.map((item) => [item.id, item]));
    const now = new Date().toISOString();
    for (const group of groups) {
      const id = `duplicate-${group.key}`;
      byId.set(id, {
        id,
        type: "duplicateRepair",
        path: group.path,
        reason: group.reason,
        local: null,
        remote: group.candidates[0] ? remoteInfo(group.path, group.candidates[0]) : null,
        remoteCandidates: group.candidates,
        createdAt: byId.get(id) && byId.get(id).createdAt || now,
        updatedAt: now,
        status: "pending"
      });
    }
    await this.saveReviewQueue({ version: 1, items: Array.from(byId.values()) });
  }

  reviewItemFrom(entry, localItem, remoteItem) {
    const id = reviewIdentityKey(entry.path, localItem, remoteItem);
    const now = new Date().toISOString();
    return {
      id,
      path: entry.path,
      reason: entry.reason || "changed on both sides",
      local: localItem || null,
      remote: remoteItem || null,
      createdAt: now,
      updatedAt: now,
      status: "pending"
    };
  }

  reviewItemsForPlan(plan, context) {
    return (plan.entries || [])
      .filter((entry) => entry.action === "conflict")
      .map((entry) => this.reviewItemFrom(
        entry,
        context.local && context.local[entry.path] || null,
        context.remote && context.remote[entry.path] || null
      ));
  }

  async reconcileReviewQueue(plan, reviewItems) {
    const existing = await this.loadReviewQueue();
    const conflictPaths = new Set((plan.entries || [])
      .filter((entry) => entry.action === "conflict")
      .map((entry) => entry.path));
    const incomingById = new Map((reviewItems || []).map((item) => [item.id, item]));
    const nextById = new Map();
    for (const item of existing.items) {
      if (item.type === "duplicateRepair") {
        nextById.set(item.id, item);
        continue;
      }
      if (!conflictPaths.has(item.path)) {
        continue;
      }
      const replacement = incomingById.get(item.id);
      if (replacement) {
        replacement.createdAt = item.createdAt || replacement.createdAt;
        nextById.set(item.id, replacement);
        incomingById.delete(item.id);
      }
    }
    for (const item of incomingById.values()) {
      nextById.set(item.id, item);
    }
    const next = { version: 1, items: Array.from(nextById.values()).sort((a, b) => a.path.localeCompare(b.path)) };
    if (jsonValuesEqual(existing, next)) {
      this.reviewCount = next.items.length;
      this.clearSyncStatus();
      return false;
    }
    await this.saveReviewQueue(next);
    return true;
  }

  async openConflictReview() {
    if (this.syncing) {
      new Notice("Wait for DriveBridge sync to finish before reviewing conflicts.");
      return;
    }
    const queue = await this.loadReviewQueue();
    const modal = new DriveBridgeConflictReviewModal(this.app, this, queue);
    modal.open();
  }

  async resolveReviewItem(itemId, action, options = {}) {
    const ownsSyncLock = !options.lockHeld;
    if (this.syncing && ownsSyncLock) {
      throw new Error("DriveBridge is already running.");
    }
    if (ownsSyncLock) this.syncing = true;
    try {
      const queue = await this.loadReviewQueue();
      const item = queue.items.find((candidate) => candidate.id === itemId);
      if (!item) {
        throw new Error("This conflict is no longer pending.");
      }
      await this.ensureAccessToken();
      const rootFolderId = await this.ensureRootFolder();
      const localItem = await this.localInfoByPath(item.path);
      const remoteItem = item.remote && item.remote.id
        ? await this.remoteInfoById(item.path, item.remote.id)
        : null;
      if (reviewIdentityKey(item.path, localItem, remoteItem) !== item.id) {
        throw new Error("Local or Drive changed after this review was shown. Run sync to refresh the comparison.");
      }

      let resolvedSnapshot;
      if (action === "keepLocal" || action === "keepBoth") {
        if (action === "keepBoth") {
          await this.writeConflictCopy(item.path, remoteItem);
        }
        const uploadStart = await this.localInfoByPath(item.path);
        if (reviewIdentityKey(item.path, uploadStart, remoteItem) !== item.id) {
          throw new Error("Local or Drive changed before the reviewed version could be applied. Run sync to refresh the review.");
        }
        const uploaded = await this.uploadLocalFile(item.path, rootFolderId, remoteItem, { duplicateGuard: false });
        const localAfter = await this.localInfoByPath(item.path);
        if (!sameLocalStrict(uploadStart, localAfter)) {
          throw new Error("Local changed while the reviewed version was uploading. Run sync again.");
        }
        resolvedSnapshot = this.snapshotFrom(localAfter, uploaded);
      } else if (action === "keepRemote") {
        await this.downloadRemoteFile(item.path, remoteItem, { plannedLocal: localItem });
        const localAfter = await this.localInfoByPath(item.path);
        if (!(await this.hasSameContent(item.path, localAfter, remoteItem))) {
          throw new Error("Downloaded Drive version could not be reverified.");
        }
        resolvedSnapshot = this.snapshotFrom(localAfter, remoteItem);
      } else {
        return;
      }

      const snapshot = await this.loadSnapshot();
      snapshot[item.path] = resolvedSnapshot;
      await this.saveSnapshot(snapshot);
      const remoteState = await this.scanRemoteVault(rootFolderId);
      await this.saveRemoteSnapshot(
        rootFolderId,
        remoteState.files,
        remoteState.deleted,
        {},
        { [item.path]: resolvedSnapshot.remote }
      );
      await this.saveReviewQueue({
        version: 1,
        items: queue.items.filter((candidate) => candidate.id !== item.id)
      });
      this.settings.lastSyncStatus = this.reviewCount ? "completed_incomplete" : "completed";
      this.settings.lastSyncSummary = withDisplayLogTime(`Conflict resolved: ${item.path}\nRemaining reviews: ${this.reviewCount}`);
      await this.saveSettings();
      if (!options.silent) {
        new Notice(`DriveBridge conflict resolved: ${item.path}`);
      }
      return item.path;
    } finally {
      if (ownsSyncLock) {
        this.syncing = false;
        this.clearSyncStatus();
      }
    }
  }

  async resolveReviewItems(itemIds, action) {
    if (this.syncing) {
      throw new Error("DriveBridge is already running.");
    }
    if (action !== "keepLocal" && action !== "keepRemote") {
      throw new Error("Bulk review supports only Local or Drive as canonical.");
    }
    const pendingIds = Array.from(new Set(Array.isArray(itemIds) ? itemIds.filter(Boolean) : []));
    if (!pendingIds.length) {
      return { resolved: [], failed: [] };
    }

    this.syncing = true;
    const result = { resolved: [], failed: [] };
    try {
      for (const itemId of pendingIds) {
        try {
          const path = await this.resolveReviewItem(itemId, action, { lockHeld: true, silent: true });
          result.resolved.push({ id: itemId, path });
        } catch (err) {
          result.failed.push({
            id: itemId,
            message: err && err.message ? err.message : String(err)
          });
        }
      }
      return result;
    } finally {
      this.syncing = false;
      this.clearSyncStatus();
    }
  }

  async writeJournal(journal) {
    await this.writePluginDataFile(JOURNAL_FILE, JSON.stringify(journal, null, 2));
  }

  async safeWriteJournal(journal) {
    try {
      await this.writeJournal(journal);
    } catch (err) {
      console.error("[drivebridge-obsidian-sync] failed to write journal", err);
    }
  }

  async readOperationJournal() {
    return this.loadPluginDataJsonWithBackup(
      OPERATION_JOURNAL_FILE,
      OPERATION_JOURNAL_BACKUP_FILE,
      null,
      validateOperationJournal,
      "Recovery journal could not be read."
    );
  }

  async writeOperationJournal(journal) {
    validateOperationJournal(journal);
    this.operationJournalCache = journal;
    this.operationJournalDirty = false;
    this.operationJournalDirtyCount = 0;
    this.operationJournalLastFlushAt = Date.now();
    await this.writePluginDataFileAtomic(
      OPERATION_JOURNAL_FILE,
      OPERATION_JOURNAL_BACKUP_FILE,
      JSON.stringify(journal)
    );
  }

  markOperationJournalDirty() {
    this.operationJournalDirty = true;
    this.operationJournalDirtyCount++;
  }

  async flushOperationJournal(force = false) {
    if (!this.operationJournalCache || !this.operationJournalDirty) {
      return;
    }
    const elapsed = Date.now() - (this.operationJournalLastFlushAt || 0);
    if (!force && this.operationJournalDirtyCount < 20 && elapsed < 2500) {
      return;
    }
    await this.writeOperationJournal(this.operationJournalCache);
  }

  async safeFlushOperationJournal(force = false) {
    try {
      await this.flushOperationJournal(force);
    } catch (err) {
      console.error("[drivebridge-obsidian-sync] failed to flush operation journal", err);
    }
  }

  async initializeOperationJournal(runId, plan, context) {
    return this.prepareOperationJournal(runId, plan, context, null);
  }

  async prepareOperationJournal(runId, plan, context, existingJournal = null) {
    const previousOperations = existingJournal && existingJournal.runId === runId
      ? existingJournal.operations || {}
      : {};
    const needsReservedId = plan.entries.filter((entry) => {
      const previous = previousOperations[entry.path];
      return this.shouldJournalOperation(entry) &&
        entry.action === "upload" &&
        !context.remote[entry.path] &&
        !(previous && previous.reservedRemoteId);
    });
    const folderPrefixes = Array.from(new Set(needsReservedId.flatMap((entry) => {
      const parts = entry.path.split("/").slice(0, -1);
      return parts.map((_, index) => parts.slice(0, index + 1).join("/"));
    })));
    const previousFolderReservations = existingJournal && existingJournal.folderReservations || {};
    const missingFolderPrefixes = folderPrefixes.filter((prefix) => !previousFolderReservations[prefix]);
    const reservedIds = await this.reserveDriveIds(needsReservedId.length + missingFolderPrefixes.length);
    const reservedByPath = new Map(needsReservedId.map((entry, index) => [entry.path, reservedIds[index]]));
    const folderReservations = Object.assign({}, previousFolderReservations);
    missingFolderPrefixes.forEach((prefix, index) => {
      folderReservations[prefix] = reservedIds[needsReservedId.length + index];
    });
    const operations = {};
    for (const entry of plan.entries) {
      if (!this.shouldJournalOperation(entry)) {
        continue;
      }
      const previous = previousOperations[entry.path] && previousOperations[entry.path].action === entry.action
        ? previousOperations[entry.path]
        : null;
      operations[entry.path] = Object.assign({}, previous || {}, {
        runId,
        operationId: previous && previous.operationId
          ? previous.operationId
          : `${runId}-${randomId(8)}`,
        path: entry.path,
        action: entry.action,
        fromPath: entry.fromPath || (previous && previous.fromPath) || "",
        status: previous && previous.status === "done" ? "done" : "pending",
        phase: previous && previous.phase ? previous.phase : "prepared",
        reason: entry.reason || "",
        localBefore: context.local[entry.path] || null,
        remoteBefore: context.remote[entry.path] || (entry.fromPath ? context.remote[entry.fromPath] : null) || null,
        reservedRemoteId: previous && previous.reservedRemoteId
          ? previous.reservedRemoteId
          : reservedByPath.get(entry.path) || "",
        tempPath: this.partialDownloadPath(entry.path),
        startedAt: previous && previous.startedAt || "",
        completedAt: previous && previous.completedAt || "",
        error: previous && previous.error || null
      });
    }
    await this.writeOperationJournal({
      version: 2,
      runId,
      startedAt: existingJournal && existingJournal.startedAt || new Date().toISOString(),
      completedAt: "",
      status: "running",
      expectedRemoteSnapshot: {
        fileId: context.remoteSnapshotFileId || "",
        modifiedTime: context.remoteSnapshotModifiedTime || ""
      },
      folderReservations,
      operations
    });
  }

  reservedRemoteIdForOperation(runId, path) {
    const journal = this.operationJournalCache;
    const operation = journal && journal.runId === runId && journal.operations
      ? journal.operations[path]
      : null;
    return operation && operation.reservedRemoteId || "";
  }

  operationIdForPath(runId, path) {
    const journal = this.operationJournalCache;
    const operation = journal && journal.runId === runId && journal.operations
      ? journal.operations[path]
      : null;
    return operation && operation.operationId || "";
  }

  resumableStateForOperation(runId, path) {
    const journal = this.operationJournalCache;
    const operation = journal && journal.runId === runId && journal.operations
      ? journal.operations[path]
      : null;
    return {
      uploadSessionUrl: operation && operation.uploadSessionUrl || "",
      uploadedBytes: Number(operation && operation.uploadedBytes || 0)
    };
  }

  async updateOperation(runId, entry, status, context, err, details = {}) {
    if (!runId || !entry || !entry.path) {
      return;
    }
    const journal = this.operationJournalCache || await this.readOperationJournal();
    if (!journal || journal.runId !== runId) {
      return;
    }
    this.operationJournalCache = journal;
    if (!journal.operations[entry.path] && !this.shouldJournalOperation(entry)) {
      return;
    }
    const current = journal.operations[entry.path] || {
      runId,
      path: entry.path,
      action: entry.action,
      fromPath: entry.fromPath || "",
      localBefore: context.local[entry.path] || null,
      remoteBefore: context.remote[entry.path] || (entry.fromPath ? context.remote[entry.fromPath] : null) || null,
      tempPath: this.partialDownloadPath(entry.path)
    };
    current.status = status;
    for (const [key, value] of Object.entries(details || {})) {
      if (value !== undefined) {
        current[key] = value;
      }
    }
    if (status === "in_progress") {
      current.startedAt = current.startedAt || new Date().toISOString();
    }
    if (status === "done" || status === "failed" || status === "skipped") {
      current.completedAt = new Date().toISOString();
    }
    if (err) {
      current.error = {
        message: err.message || String(err),
        code: err.code || "",
        time: new Date().toISOString()
      };
    } else if (status === "done") {
      current.error = null;
    }
    journal.operations[entry.path] = current;
    this.markOperationJournalDirty();
    await this.flushOperationJournal(Boolean(err) || status === "failed" || status === "skipped");
  }

  shouldJournalOperation(entry) {
    return entry && entry.action !== "skip" && entry.action !== "adopt";
  }

  async markOperationJournalComplete(runId, executed) {
    const journal = this.operationJournalCache || await this.readOperationJournal();
    if (!journal || journal.runId !== runId) {
      return;
    }
    this.operationJournalCache = journal;
    journal.completedAt = new Date().toISOString();
    journal.status = executed.errors.length
      ? "recovery_required"
      : (executed.skippedChanged.length || executed.skippedSafe.length || executed.reviewItems.length)
        ? "completed_incomplete"
        : "completed";
    journal.stats = executed.stats;
    this.markOperationJournalDirty();
    await this.flushOperationJournal(true);
  }

  async markOperationJournalCommitPending(runId, executed) {
    const journal = this.operationJournalCache || await this.readOperationJournal();
    if (!journal || journal.runId !== runId) {
      return;
    }
    this.operationJournalCache = journal;
    journal.status = "commit_pending";
    journal.commitPendingAt = new Date().toISOString();
    journal.commitSummary = {
      remoteMutationPaths: Object.keys(executed.remoteMutations || {}),
      remoteSnapshotUpdatePaths: Object.keys(executed.remoteSnapshotUpdates || {}),
      remoteDeletePaths: Object.keys(executed.remoteDeleted || {})
    };
    this.markOperationJournalDirty();
    await this.flushOperationJournal(true);
  }

  async updateOperationJournalSnapshotCommit(runId, result) {
    const journal = this.operationJournalCache || await this.readOperationJournal();
    if (!journal || journal.runId !== runId) {
      return;
    }
    this.operationJournalCache = journal;
    journal.remoteSnapshotCommit = Object.assign({ committedAt: new Date().toISOString() }, result || {});
    this.markOperationJournalDirty();
    await this.flushOperationJournal(true);
  }

  async checkInterruptedSync() {
    const journal = await this.readOperationJournal();
    const partials = await this.findPartialDownloads();
    const recoveryStatuses = new Set(["running", "commit_pending", "recovery_required", "completed_with_errors"]);
    const operations = journal && recoveryStatuses.has(journal.status)
      ? Object.values(journal.operations || {})
      : [];
    const inProgress = operations.filter((operation) => operation.status === "in_progress");
    const pending = operations.filter((operation) => operation.status === "pending");
    const done = operations.filter((operation) => operation.status === "done");
    const failed = operations.filter((operation) => operation.status === "failed");
    const journalRunning = Boolean(journal && recoveryStatuses.has(journal.status));
    return {
      interrupted: journalRunning || partials.length > 0,
      runId: journal && journal.runId ? journal.runId : "",
      journal,
      inProgress,
      pending,
      done,
      failed,
      lastActivityAt: latestJournalActivityAt(journal),
      partials
    };
  }

  formatInterruptedSyncMessage(recovery) {
    const lines = [
      "Previous DriveBridge sync appears interrupted. Run Preview first or use recovery actions.",
      `Journal status: ${recovery && recovery.journal && recovery.journal.status || "none"}`,
      `Done: ${recovery && recovery.done ? recovery.done.length : 0}`,
      `Pending: ${recovery && recovery.pending ? recovery.pending.length : 0}`,
      `In-progress: ${recovery && recovery.inProgress ? recovery.inProgress.length : 0}`,
      `Failed: ${recovery && recovery.failed ? recovery.failed.length : 0}`,
      `Partial files: ${recovery && recovery.partials ? recovery.partials.length : 0}`
    ];
    if (recovery && recovery.lastActivityAt) {
      lines.push(`Stopped at: ${formatLogDateTime(new Date(recovery.lastActivityAt))}`);
    } else {
      lines.push(`Detected at: ${formatLogDateTime(new Date())}`);
    }
    return lines.join("\n");
  }

  async reconcileRecoveryContext(recovery, context) {
    const journal = recovery && recovery.journal;
    if (!journal) {
      return;
    }
    this.operationJournalCache = journal;
    context.remoteBase = Object.assign({}, context.remote);
    context.recoveredRemoteMutations = {};
    context.recoveredRemoteDeleted = {};
    for (const operation of Object.values(journal.operations || {})) {
      if (!operation) {
        continue;
      }
      if (isExternalFilePath(operation.path) || isExternalFilePath(operation.fromPath)) {
        continue;
      }
      if (operation.action === "deleteRemote") {
        const plannedRemote = operation.remoteBefore || null;
        if (!context.remote[operation.path] || !plannedRemote || !plannedRemote.id) {
          continue;
        }
        if (this.syncMetrics) {
          this.syncMetrics.recoveryLookups++;
        }
        const current = await this.remoteInfoById(operation.path, plannedRemote.id);
        if (!current) {
          delete context.remote[operation.path];
          context.recoveredRemoteMutations[operation.path] = null;
          context.recoveredRemoteDeleted[operation.path] = this.remoteDeleteTombstone(plannedRemote);
          this.markRecoveredOperation(operation, null, true);
        } else {
          context.remote[operation.path] = current;
        }
        continue;
      }
      if (operation.action === "moveRemote") {
        const fromPath = operation.fromPath || "";
        const plannedRemote = operation.remoteBefore || null;
        if (!fromPath || !plannedRemote || !plannedRemote.id ||
            (context.remote[operation.path] && context.remote[operation.path].id === plannedRemote.id)) {
          continue;
        }
        if (this.syncMetrics) {
          this.syncMetrics.recoveryLookups++;
        }
        const current = await this.remoteInfoById(operation.path, plannedRemote.id);
        const expectedParentId = await this.findRemoteParentReadOnly(operation.path, context.rootFolderId);
        if (current && expectedParentId && current.name === basename(operation.path) && current.parentId === expectedParentId) {
          delete context.remote[fromPath];
          context.remote[operation.path] = current;
          context.recoveredRemoteMutations[fromPath] = null;
          context.recoveredRemoteMutations[operation.path] = current;
          this.markRecoveredOperation(operation, current, true);
        }
        continue;
      }
      if (operation.action !== "upload") {
        continue;
      }
      const knownRemote = context.remote[operation.path];
      const knownId = operation.reservedRemoteId ||
        (operation.remoteResult && operation.remoteResult.id) ||
        (operation.remoteBefore && operation.remoteBefore.id) || "";
      if (knownRemote && knownId && operation.remoteResult && knownRemote.id === knownId &&
          sameRemoteContent(knownRemote, operation.remoteResult)) {
        continue;
      }
      let remote = null;
      if (this.syncMetrics) {
        this.syncMetrics.recoveryLookups++;
      }
      if (knownId) {
        remote = await this.remoteInfoById(operation.path, knownId);
      } else if (Object.prototype.hasOwnProperty.call(this, "findRemoteFileByExactName")) {
        // Preserve an injected adapter/test seam while production uses candidate-aware recovery below.
        remote = await this.findRemoteFileByExactName(operation.path, context.rootFolderId);
      } else {
        const candidates = await this.findRemoteFileCandidates(operation.path, context.rootFolderId);
        if (candidates.length > 1) {
          const ordered = candidates.slice().sort(compareRemoteCreationOrder);
          const sameContent = ordered.every((candidate) => sameDriveContentExact(ordered[0], candidate));
          await this.enqueueDuplicateRepairReviews([{
            key: md5Hex(new TextEncoder().encode(`${operation.path}\n${ordered.map((item) => item.id).join(",")}`).buffer),
            path: operation.path,
            candidates: ordered,
            reason: sameContent
              ? "Recovery found multiple byte-identical candidates; Repair must isolate extras before snapshot commit"
              : "Recovery found multiple different or unverifiable candidates"
          }]);
          if (!sameContent) {
            this.markRecoveredOperation(operation, null, false);
            continue;
          }
          remote = remoteInfo(operation.path, ordered[0]);
        } else {
          remote = candidates.length ? remoteInfo(operation.path, candidates[0]) : null;
        }
      }
      if (!remote) {
        continue;
      }
      context.remote[operation.path] = remote;
      context.recoveredRemoteMutations[operation.path] = remote;
      let contentMatches = false;
      if (await this.localPathExists(operation.path) && remote.md5Checksum) {
        const currentLocal = await this.localInfoByPath(operation.path);
        if (Number(currentLocal.size || 0) !== Number(remote.size || 0)) {
          this.markRecoveredOperation(operation, remote, false);
          continue;
        }
        const localMd5 = await this.localMd5ByPath(operation.path);
        contentMatches = localMd5 === remote.md5Checksum.toLowerCase();
      }
      this.markRecoveredOperation(operation, remote, contentMatches);
    }
    this.markOperationJournalDirty();
    await this.flushOperationJournal(true);
  }

  markRecoveredOperation(operation, remote, success) {
    operation.remoteResult = remote;
    operation.phase = success ? "remote_verified" : "review_required";
    operation.status = success ? "done" : "failed";
    operation.completedAt = success ? new Date().toISOString() : operation.completedAt || "";
    operation.error = success ? null : {
      message: "The observed Google Drive result differs from the planned operation and needs review.",
      code: "DRIVEBRIDGE_RECOVERY_CONTENT_MISMATCH",
      time: new Date().toISOString()
    };
  }

  async previewRecovery() {
    const recovery = await this.checkInterruptedSync();
    const operations = recovery.journal ? Object.values(recovery.journal.operations || {}) : [];
    const dangerousInProgress = recovery.inProgress.filter((operation) => this.isDangerousRecoveryOperation(operation));
    const pendingSafe = operations.filter((operation) => this.isSafeRecoveryOperation(operation));
    const done = operations.filter((operation) => operation.status === "done");
    const failed = operations.filter((operation) => operation.status === "failed");
    const blockers = [];
    if (!recovery.journal) {
      blockers.push("No operation journal found.");
    }
    if (recovery.partials.length) {
      blockers.push(`${recovery.partials.length} partial/replacement file(s) remain. Use Discard partial downloads before resume.`);
    }
    if (dangerousInProgress.length) {
      blockers.push(`${dangerousInProgress.length} dangerous in-progress operation(s) require manual review.`);
    }
    const safe = Boolean(recovery.journal) && blockers.length === 0;
    this.settings.recoveryPreviewRunId = recovery.runId;
    this.settings.recoveryPreviewSafe = safe;
    this.settings.recoveryPlanPreviewRunId = "";
    this.settings.recoveryPlanPreviewAt = 0;
    this.settings.recoveryPlanPreviewSafe = false;
    this.settings.lastRecoverySummary = withDisplayLogTime([
      "Recovery preview",
      `Run ID: ${recovery.runId || "none"}`,
      `Interrupted: ${recovery.interrupted ? "yes" : "no"}`,
      `Done operations: ${done.length}`,
      `Safe pending/failed/skipped operations: ${pendingSafe.length}`,
      `Failed operations: ${failed.length}`,
      `In-progress operations: ${recovery.inProgress.length}`,
      `Partial/replacement files: ${recovery.partials.length}`,
      `Resume gate: ${safe ? "recovery preview passed; run normal Preview next" : "blocked"}`,
      ...(blockers.length ? ["", "Blockers:", ...blockers.map((item) => `- ${item}`)] : [])
    ].join("\n"));
    this.settings.lastSyncSummary = this.settings.lastRecoverySummary;
    await this.saveSettings();
    new Notice(safe ? "Recovery preview passed. Run normal Preview next." : "Recovery preview found blockers.", 10000);
  }

  isDangerousRecoveryOperation(operation) {
    const manualConflict = operation && operation.action === "conflict" &&
      (this.settings.conflictAction || DEFAULT_SETTINGS.conflictAction) === "manualReview";
    return operation && !manualConflict &&
      (operation.action === "conflict" || operation.action === "deleteLocal" || operation.action === "deleteRemote");
  }

  isSafeRecoveryOperation(operation) {
    return operation &&
      (operation.status === "pending" || operation.status === "failed" || operation.status === "skipped") &&
      !this.isDangerousRecoveryOperation(operation);
  }

  recoveryPreviewIsCurrent(recovery) {
    return recovery &&
      recovery.runId &&
      this.settings.recoveryPreviewRunId === recovery.runId &&
      this.settings.recoveryPreviewSafe;
  }

  assertRecoveryResumeAllowed(recovery) {
    if (!recovery || !recovery.journal) {
      throw new Error("No recovery journal found. Use normal Run sync instead.");
    }
    if (!this.recoveryPreviewIsCurrent(recovery)) {
      throw new Error("Run Preview recovery before Resume safe operations.");
    }
    if (this.settings.recoveryPlanPreviewRunId !== recovery.runId || !this.settings.recoveryPlanPreviewAt) {
      throw new Error("Run normal Preview after Preview recovery before Resume safe operations.");
    }
    if (!this.settings.recoveryPlanPreviewSafe) {
      throw new Error("The Normal Preview approval is missing or stale. Run Normal Preview again; Safe resume will defer conflict/delete actions and run only safe operations.");
    }
    if (recovery.partials.length) {
      throw new Error("Partial/replacement files remain. Use Discard partial downloads, then Preview recovery and normal Preview again.");
    }
    const dangerousInProgress = recovery.inProgress.filter((operation) => this.isDangerousRecoveryOperation(operation));
    if (dangerousInProgress.length) {
      throw new Error("Dangerous in-progress conflict/delete operation requires manual review before resume.");
    }
  }

  assertResumePlanSafe(plan) {
    const unsafe = this.unsafeResumePlanEntries(plan);
    if (unsafe.length) {
      throw new Error(`Recovery safety check failed: ${unsafe.length} conflict/delete action(s) were not deferred.`);
    }
  }

  unsafeResumePlanEntries(plan) {
    return plan.entries.filter((entry) => {
      const manualConflict = entry.action === "conflict" &&
        (this.settings.conflictAction || DEFAULT_SETTINGS.conflictAction) === "manualReview";
      return !manualConflict &&
        (entry.action === "conflict" || entry.action === "deleteLocal" || entry.action === "deleteRemote");
    });
  }

  resumeDeferredActionCounts(entries) {
    const actions = Array.isArray(entries) ? entries : [];
    return {
      deletes: actions.filter((entry) => entry.action === "deleteLocal" || entry.action === "deleteRemote").length,
      conflicts: actions.filter((entry) => entry.action === "conflict").length
    };
  }

  safeResumePlan(plan) {
    const unsafe = new Set(this.unsafeResumePlanEntries(plan).map((entry) => `${entry.action}\n${entry.path}`));
    const entries = plan.entries.map((entry) => {
      if (!unsafe.has(`${entry.action}\n${entry.path}`)) {
        return entry;
      }
      return Object.assign({}, entry, {
        action: "skip",
        deferredAction: entry.action,
        reason: `${entry.action} deferred by Recovery safe resume; review it in Normal Preview after recovery completes`
      });
    });
    return { entries, stats: statsFromEntries(entries) };
  }

  recoveryDonePaths(recovery) {
    const operations = recovery && recovery.journal ? Object.values(recovery.journal.operations || {}) : [];
    return new Set(operations.filter((operation) => operation.status === "done").map((operation) => operation.path));
  }

  async findPartialDownloads() {
    const result = [];
    await this.collectPartialDownloads("", result);
    return result;
  }

  async collectPartialDownloads(folderPath, result) {
    let listing;
    try {
      listing = await this.app.vault.adapter.list(folderPath);
    } catch (err) {
      return;
    }
    for (const filePath of listing.files || []) {
      if (filePath.endsWith(".drivebridge-partial") || filePath.includes(".drivebridge-replace-")) {
        result.push(filePath);
      }
    }
    for (const childFolder of listing.folders || []) {
      if (!this.isAlwaysExcluded(childFolder)) {
        await this.collectPartialDownloads(childFolder, result);
      }
    }
  }

  async discardPartialDownloads() {
    const partials = await this.findPartialDownloads();
    for (const path of partials) {
      if (await this.app.vault.adapter.exists(path)) {
        await this.app.vault.adapter.remove(path);
      }
    }
    const journal = await this.readOperationJournal();
    if (journal && ["running", "commit_pending", "recovery_required", "completed_with_errors"].includes(journal.status)) {
      journal.status = "discarded";
      journal.completedAt = new Date().toISOString();
      await this.writeOperationJournal(journal);
    }
    this.settings.recoveryPreviewRunId = "";
    this.settings.recoveryPreviewSafe = false;
    this.settings.recoveryPlanPreviewRunId = "";
    this.settings.recoveryPlanPreviewAt = 0;
    this.settings.recoveryPlanPreviewSafe = false;
    this.settings.lastRecoverySummary = withDisplayLogTime(`Discarded ${partials.length} DriveBridge partial/replacement file(s). Run Preview before syncing.`);
    this.settings.lastSyncSummary = this.settings.lastRecoverySummary;
    await this.saveSettings();
    new Notice(this.settings.lastRecoverySummary, 10000);
  }

  async localInfo(file, previousLocal = null) {
    const info = {
      path: file.path,
      size: file.stat.size,
      mtime: file.stat.mtime
    };
    if (shouldHashLocalFile(file.path, file.stat.size)) {
      if (canReuseLocalHash(previousLocal, info)) {
        info.sha256 = previousLocal.sha256;
        this.rememberLocalHashes(info, { sha256: previousLocal.sha256 });
      } else {
        const hashes = await this.localHashesForPath(file.path, info, () => this.app.vault.readBinary(file));
        info.sha256 = hashes.sha256;
      }
    }
    return info;
  }

  async localInfoByPath(path, previousLocal = null) {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (file instanceof TFile) {
      return this.localInfo(file, previousLocal);
    }
    if (file) {
      throw new Error(`Local path is not a file: ${path}`);
    }
    const stat = await this.app.vault.adapter.stat(path);
    if (!stat) {
      throw new Error(`Local file not found: ${path}`);
    }
    const info = {
      path,
      size: stat.size,
      mtime: stat.mtime
    };
    if (shouldHashLocalFile(path, stat.size)) {
      if (canReuseLocalHash(previousLocal, info)) {
        info.sha256 = previousLocal.sha256;
        this.rememberLocalHashes(info, { sha256: previousLocal.sha256 });
      } else {
        const hashes = await this.localHashesForPath(path, info, () => this.app.vault.adapter.readBinary(path));
        info.sha256 = hashes.sha256;
      }
    }
    return info;
  }

  async localStatInfoByPath(path) {
    if (!this.app || !this.app.vault) {
      return this.localInfoByPath(path);
    }
    const file = this.app.vault.getAbstractFileByPath(path);
    if (file instanceof TFile) {
      return { path, size: file.stat.size, mtime: file.stat.mtime };
    }
    const stat = await this.app.vault.adapter.stat(path);
    if (!stat) {
      throw new Error(`Local file not found: ${path}`);
    }
    return { path, size: stat.size, mtime: stat.mtime };
  }

  async readLocalBinary(path) {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (file instanceof TFile) {
      return this.app.vault.readBinary(file);
    }
    return this.app.vault.adapter.readBinary(path);
  }

  async localMd5ByPath(path) {
    const info = await this.localStatInfoByPath(path);
    const hashes = await this.localHashesForPath(path, info, () => this.readLocalBinary(path));
    return hashes.md5;
  }

  localHashCacheKey(info) {
    return `${info.path}\n${Number(info.size || 0)}\n${Number(info.mtime || 0)}`;
  }

  rememberLocalHashes(info, hashes) {
    this.localHashCache = this.localHashCache || new Map();
    const key = this.localHashCacheKey(info);
    const previous = this.localHashCache.get(key) || {};
    this.localHashCache.set(key, Object.assign({}, previous, hashes));
  }

  async localHashesForPath(path, info, reader) {
    this.localHashCache = this.localHashCache || new Map();
    const normalizedInfo = Object.assign({ path }, info);
    const key = this.localHashCacheKey(normalizedInfo);
    const cached = this.localHashCache.get(key);
    if (cached && cached.sha256 && cached.md5) {
      if (this.syncMetrics) this.syncMetrics.localHashCacheHits++;
      return cached;
    }
    const data = await reader();
    const hashes = {
      sha256: cached && cached.sha256 ? cached.sha256 : await sha256Hex(data),
      md5: cached && cached.md5 ? cached.md5 : md5Hex(data)
    };
    this.localHashCache.set(key, hashes);
    return hashes;
  }

  async hasSameContent(path, localItem, remoteItem) {
    if (!localItem || !remoteItem) {
      return false;
    }
    if (Number(localItem.size || 0) !== Number(remoteItem.size || 0)) {
      return false;
    }
    if (!remoteItem.md5Checksum) {
      return false;
    }
    try {
      const localMd5 = await this.localMd5ByPath(path);
      return localMd5 === remoteItem.md5Checksum.toLowerCase();
    } catch (err) {
      return false;
    }
  }

  async localPathExists(path) {
    const file = this.app.vault.getAbstractFileByPath(path);
    return file instanceof TFile || await this.app.vault.adapter.exists(path);
  }

  async assertLocalUnchangedSincePlan(path, plannedLocal, strict = false) {
    if (!plannedLocal) {
      if (await this.localPathExists(path)) {
        throw this.changedDuringSyncError(`Local file appeared during sync: ${path}`, "local");
      }
      return;
    }
    if (!(await this.localPathExists(path))) {
      throw this.changedDuringSyncError(`Local file changed during sync: ${path}`, "local");
    }
    const currentInfo = await this.localInfoByPath(path);
    if (!(strict ? sameLocalStrict(plannedLocal, currentInfo) : sameLocal(plannedLocal, currentInfo))) {
      throw this.changedDuringSyncError(`Local file changed during sync: ${path}`, "local");
    }
  }

  async prefetchRemoteInfoForEntries(entries, context) {
    this.remoteInfoCache = this.remoteInfoCache || new Map();
    const byId = new Map();
    for (const entry of entries || []) {
      // Downloads are read-only on Drive and verify checksum before replacing
      // local content, so they can safely use the short-lived batch cache.
      // Every Drive-mutating action performs its own just-in-time single GET.
      if (!entry || entry.action !== "download") {
        continue;
      }
      const planned = entry.fromPath
        ? context.remote && context.remote[entry.fromPath]
        : context.remote && context.remote[entry.path];
      if (planned && planned.id && !this.remoteInfoCache.has(planned.id)) {
        byId.set(planned.id, entry.fromPath || entry.path);
      }
    }
    const ids = Array.from(byId.keys());
    for (let index = 0; index < ids.length; index += 100) {
      const batch = ids.slice(index, index + 100);
      const values = await this.batchGetRemoteInfo(batch);
      for (let itemIndex = 0; itemIndex < batch.length; itemIndex++) {
        const id = batch[itemIndex];
        const file = values[itemIndex];
        const path = byId.get(id) || file && file.name || "";
        this.remoteInfoCache.set(id, {
          value: file && !file.trashed ? remoteInfo(path, file) : null,
          fetchedAt: Date.now()
        });
      }
    }
  }

  async batchGetRemoteInfo(fileIds) {
    if (!fileIds.length) {
      return [];
    }
    if (this.syncMetrics) this.syncMetrics.remoteMetadataBatchRequests++;
    const boundary = `drivebridge-batch-${Date.now()}-${randomId(8)}`;
    const fields = "id,name,size,modifiedTime,md5Checksum,parents,trashed";
    const parts = fileIds.map((id, index) => [
      `--${boundary}`,
      "Content-Type: application/http",
      `Content-ID: <drivebridge-${index}>`,
      "",
      `GET /drive/v3/files/${encodeURIComponent(id)}?fields=${encodeURIComponent(fields)} HTTP/1.1`,
      "",
      ""
    ].join("\r\n"));
    const body = `${parts.join("")}--${boundary}--\r\n`;
    const res = await this.driveFetch("https://www.googleapis.com/batch/drive/v3", {
      method: "POST",
      retrySafe: true,
      headers: { "Content-Type": `multipart/mixed; boundary=${boundary}` },
      body
    });
    if (!res.ok) {
      await parseJsonResponse(res);
    }
    const responseText = await res.text();
    return parseDriveBatchMetadataResponse(
      responseText,
      res.headers.get("Content-Type") || res.headers.get("content-type") || "",
      fileIds.length
    );
  }

  async remoteInfoById(path, fileId, options = {}) {
    this.remoteInfoCache = this.remoteInfoCache || new Map();
    const cached = this.remoteInfoCache.get(fileId);
    if (!options.force && cached && Date.now() - cached.fetchedAt <= REMOTE_INFO_CACHE_TTL_MS) {
      return cached.value ? Object.assign({}, cached.value, { path }) : null;
    }
    const params = new URLSearchParams({
      fields: "id,name,size,modifiedTime,md5Checksum,parents,trashed"
    });
    const res = await this.driveFetch(`${DRIVE_API}/files/${fileId}?${params}`);
    if (res.status === 404) {
      this.remoteInfoCache.set(fileId, { value: null, fetchedAt: Date.now() });
      return null;
    }
    const file = await parseJsonResponse(res);
    if (file.trashed) {
      this.remoteInfoCache.set(fileId, { value: null, fetchedAt: Date.now() });
      return null;
    }
    const value = remoteInfo(path, file);
    this.remoteInfoCache.set(fileId, { value, fetchedAt: Date.now() });
    return value;
  }

  async assertRemoteUnchangedSincePlan(path, plannedRemote, options = {}) {
    if (!plannedRemote || !plannedRemote.id) {
      return null;
    }
    const currentInfo = await this.remoteInfoById(path, plannedRemote.id, options);
    if (!currentInfo || !sameRemoteStrict(plannedRemote, currentInfo)) {
      throw this.changedDuringSyncError(
        `Google Drive file differs from planned remote snapshot: ${path}`,
        "remote",
        remoteDiffDetails(plannedRemote, currentInfo),
        currentInfo
      );
    }
    return currentInfo;
  }

  async assertRemoteContentUnchangedSincePlan(path, plannedRemote, options = {}) {
    if (!plannedRemote || !plannedRemote.id) {
      return null;
    }
    const currentInfo = await this.remoteInfoById(path, plannedRemote.id, options);
    if (!currentInfo || !sameRemoteContent(plannedRemote, currentInfo)) {
      throw this.changedDuringSyncError(
        `Google Drive file differs from planned remote snapshot: ${path}`,
        "remote",
        remoteDiffDetails(plannedRemote, currentInfo),
        currentInfo
      );
    }
    return currentInfo;
  }

  changedDuringSyncError(message, side, details = "", currentRemote = undefined) {
    const error = new Error(message);
    error.code = "DRIVEBRIDGE_CHANGED_DURING_SYNC";
    error.side = side;
    error.details = details;
    if (currentRemote !== undefined) {
      error.hasCurrentRemote = true;
      error.currentRemote = currentRemote;
    }
    return error;
  }

  shouldSkipChangedDuringSync(err) {
    return this.skipChangedFilesDuringSync && err && err.code === "DRIVEBRIDGE_CHANGED_DURING_SYNC";
  }

  shouldSkipSafeConflict(err) {
    return err && err.code === "DRIVEBRIDGE_SAFE_CONFLICT_SKIP";
  }

  pluginDataPath(filename) {
    return `${this.pluginDataDir()}/${filename}`;
  }

  pluginDataDir() {
    return this.manifest.dir || `${this.getConfigDir()}/plugins/${this.manifest.id}`;
  }

  async ensureAdapterFolderPath(folderPath) {
    const parts = folderPath.split("/").filter(Boolean);
    let current = "";
    for (const part of parts) {
      current = current ? `${current}/${part}` : part;
      if (!(await this.app.vault.adapter.exists(current))) {
        await this.app.vault.adapter.mkdir(current);
      }
    }
  }

  async writePluginDataFile(filename, content) {
    await this.ensureAdapterFolderPath(this.pluginDataDir());
    const path = this.pluginDataPath(filename);
    try {
      await this.app.vault.adapter.write(path, content);
    } catch (err) {
      if (!err || !String(err.message || err).includes("Parent folder doesn't exist")) {
        throw err;
      }
      await this.ensureAdapterFolderPath(this.pluginDataDir());
      await this.app.vault.adapter.write(path, content);
    }
  }

  async readPluginDataJson(filename) {
    const path = this.pluginDataPath(filename);
    if (!(await this.app.vault.adapter.exists(path))) return null;
    const text = await this.app.vault.adapter.read(path);
    return JSON.parse(text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text);
  }

  async loadPluginDataJsonWithBackup(filename, backupFilename, missingValue, validate, failureConsequence = "Operation stopped.") {
    const candidates = [filename, backupFilename];
    const failures = [];
    for (const candidate of candidates) {
      const path = this.pluginDataPath(candidate);
      if (!(await this.app.vault.adapter.exists(path))) {
        continue;
      }
      try {
        const text = await this.app.vault.adapter.read(path);
        const value = JSON.parse(text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text);
        validate(value);
        if (candidate === backupFilename && failures.length) {
          const message = `${filename} is corrupted; using the verified ${backupFilename} backup. The damaged file was preserved.`;
          console.warn(`[drivebridge-obsidian-sync] ${message}`);
          this.pluginDataRecoveredFromBackup = this.pluginDataRecoveredFromBackup || new Set();
          this.pluginDataRecoveredFromBackup.add(filename);
          this.pluginDataRecoveryNotices = this.pluginDataRecoveryNotices || new Set();
          if (!this.pluginDataRecoveryNotices.has(filename)) {
            this.pluginDataRecoveryNotices.add(filename);
            new Notice(`DriveBridge: ${message}`, 10000);
          }
        }
        return value;
      } catch (err) {
        failures.push(`${candidate}: ${err && err.message ? err.message : String(err)}`);
      }
    }
    if (!failures.length) {
      return missingValue;
    }
    throw new Error(`${filename} is corrupted and no verified backup is available. ${failureConsequence} ${failures.join("; ")}`);
  }

  async writePluginDataFileAtomic(filename, backupFilename, content) {
    await this.ensureAdapterFolderPath(this.pluginDataDir());
    const path = this.pluginDataPath(filename);
    const backupPath = this.pluginDataPath(backupFilename);
    const tempPath = this.pluginDataPath(`${filename}.${randomId(8)}.tmp`);
    const recoveredFromBackup = Boolean(this.pluginDataRecoveredFromBackup && this.pluginDataRecoveredFromBackup.has(filename));
    const corruptedPath = recoveredFromBackup
      ? this.pluginDataPath(`${filename}.${Date.now()}.${randomId(6)}.corrupted`)
      : "";
    await this.app.vault.adapter.write(tempPath, content);
    let verified = "";
    let verificationPassed = false;
    let readFailed = false;
    for (const delayMs of ATOMIC_VERIFY_RETRY_DELAYS_MS) {
      if (delayMs) {
        await sleep(delayMs);
      }
      try {
        verified = await this.app.vault.adapter.read(tempPath);
        readFailed = false;
        if (atomicJsonContentEquivalent(content, verified)) {
          verificationPassed = true;
          break;
        }
      } catch (err) {
        readFailed = true;
      }
    }
    if (!verificationPassed) {
      await this.app.vault.adapter.remove(tempPath);
      throw new Error(
        `Atomic write verification failed for ${filename} ` +
        `(expected ${content.length} characters, ` +
        `${readFailed ? "final read failed" : `last read ${verified.length}`}, ` +
        `${ATOMIC_VERIFY_RETRY_DELAYS_MS.length} attempts).`
      );
    }
    let movedCurrent = false;
    let quarantinedCurrent = false;
    try {
      if (await this.app.vault.adapter.exists(path)) {
        if (recoveredFromBackup) {
          await this.app.vault.adapter.rename(path, corruptedPath);
          quarantinedCurrent = true;
        } else {
          if (await this.app.vault.adapter.exists(backupPath)) {
            await this.app.vault.adapter.remove(backupPath);
          }
          await this.app.vault.adapter.rename(path, backupPath);
          movedCurrent = true;
        }
      }
      await this.app.vault.adapter.rename(tempPath, path);
      if (recoveredFromBackup) {
        this.pluginDataRecoveredFromBackup.delete(filename);
      }
    } catch (err) {
      if (!(await this.app.vault.adapter.exists(path)) && movedCurrent && await this.app.vault.adapter.exists(backupPath)) {
        await this.app.vault.adapter.rename(backupPath, path);
      } else if (!(await this.app.vault.adapter.exists(path)) && quarantinedCurrent && await this.app.vault.adapter.exists(corruptedPath)) {
        await this.app.vault.adapter.rename(corruptedPath, path);
      }
      if (await this.app.vault.adapter.exists(tempPath)) {
        await this.app.vault.adapter.remove(tempPath);
      }
      throw err;
    }
  }

  getConfigDir() {
    return this.app.vault.configDir || ".obsidian";
  }

  isConfigPath(path) {
    const dir = this.getConfigDir();
    return path === dir || path.startsWith(`${dir}/`);
  }

  isExcluded(path) {
    if (this.isAlwaysExcluded(path)) {
      return true;
    }
    if (this.isConfigPath(path)) {
      return this.settings.obsidianSyncMode !== "safe" || !this.isSafeObsidianPath(path);
    }
    if (isInExcludedFolder(path, this.settings.excludedFolders)) {
      return true;
    }
    const patterns = patternLines(this.settings.excludedPatterns);
    return patterns.some((pattern) => globMatch(pattern, path));
  }

  isAlwaysExcluded(path) {
    const pluginDir = this.manifest.dir || `${this.getConfigDir()}/plugins/${this.manifest.id}`;
    if (path === pluginDir || path.startsWith(`${pluginDir}/`)) {
      return true;
    }
    if (path.endsWith("/snapshot.json") || path.endsWith("/sync-journal.json") || path.endsWith("/operation-journal.json") || path.endsWith(`/${REVIEW_QUEUE_FILE}`) || path.endsWith(`/${REMOTE_SNAPSHOT_FILE}`)) {
      return true;
    }
    const dir = this.getConfigDir();
    return OBSIDIAN_ALWAYS_EXCLUDE_PATTERNS.some((pattern) => {
      return globMatch(pattern.replace(/^\.obsidian/, dir), path);
    });
  }

  isSafeObsidianPath(path) {
    const dir = this.getConfigDir();
    return OBSIDIAN_SAFE_ALLOW_PATTERNS.some((pattern) => {
      return globMatch(pattern.replace(/^\.obsidian/, dir), path);
    });
  }

  shouldScanLocalFolder(path) {
    if (this.isAlwaysExcluded(path)) {
      return false;
    }
    if (this.isConfigPath(path)) {
      if (this.settings.obsidianSyncMode !== "safe") return false;
      const dir = this.getConfigDir();
      return OBSIDIAN_SAFE_ALLOW_PATTERNS.some((pattern) => {
        return isPrefixOfAnyPattern(path, [pattern.replace(/^\.obsidian/, dir)]);
      });
    }
    if (isInExcludedFolder(path, this.settings.excludedFolders)) {
      return false;
    }
    return !this.isExcluded(path);
  }

  shouldScanRemoteFolder(path) {
    return this.shouldScanLocalFolder(path);
  }

  updateSyncProgress(progress) {
    progress = this.enrichOverallProgress(progress);
    const text = this.formatProgressText(progress);
    const statusText = this.formatStatusProgressText(progress);
    this.currentSyncProgress = text;
    this.currentProgressState = {
      current: progress.current || 0,
      total: progress.total || 0,
      unit: progress.unit || "",
      completedItems: progress.completedItems,
      totalItems: progress.totalItems,
      elapsedText: progress.elapsedText || "",
      etaText: progress.etaText || "",
      finishText: progress.finishText || "",
      complete: Boolean(progress.complete)
    };
    const now = Date.now();
    const terminal = progress.total > 0 && progress.current >= progress.total;
    if (!terminal && now - Number(this.lastProgressRenderAt || 0) < PROGRESS_THROTTLE_MS) {
      this.pendingProgress = { text, statusText, state: this.currentProgressState };
      if (!this.progressThrottleTimer) {
        const delay = Math.max(0, PROGRESS_THROTTLE_MS - (now - Number(this.lastProgressRenderAt || 0)));
        this.progressThrottleTimer = window.setTimeout(() => {
          this.progressThrottleTimer = null;
          const pending = this.pendingProgress;
          this.pendingProgress = null;
          if (pending) {
            this.renderSyncProgress(pending.text, pending.statusText, pending.state);
          }
        }, delay);
      }
      return;
    }
    this.pendingProgress = null;
    this.renderSyncProgress(text, statusText, this.currentProgressState);
  }

  enrichOverallProgress(progress) {
    const enriched = Object.assign({}, progress || {});
    const context = this.overallProgressContext;
    if (!context) {
      return enriched;
    }
    const now = Date.now();
    const current = Math.max(0, Number(enriched.current || 0));
    const total = Math.max(0, Number(enriched.total || context.totalBytes || 0));
    const completedItems = Math.max(0, Number(context.completedItems || 0));
    const totalItems = Math.max(0, Number(context.totalItems || 0));
    const elapsedMs = Math.max(0, now - Number(context.startedAt || now));
    const etaElapsedMs = Math.max(0, now - Number(context.etaStartedAt || context.startedAt || now));
    enriched.completedItems = completedItems;
    enriched.totalItems = totalItems;
    enriched.elapsedText = formatDurationCompact(elapsedMs);
    if (enriched.complete) {
      enriched.etaText = "Done";
      return enriched;
    }
    const basisCurrent = total > 0 ? Math.min(current, total) : completedItems;
    const basisTotal = total > 0 ? total : totalItems;
    if (basisTotal > 0 && basisCurrent >= basisTotal) {
      enriched.etaText = "Finalizing...";
      return enriched;
    }
    if (etaElapsedMs < 3000 || basisCurrent <= 0 || basisTotal <= basisCurrent) {
      enriched.etaText = "Estimating...";
      return enriched;
    }
    const etaMs = Math.min(
      7 * 24 * 60 * 60 * 1000,
      Math.max(0, etaElapsedMs * (basisTotal - basisCurrent) / basisCurrent)
    );
    enriched.etaText = `about ${formatDurationCompact(etaMs)}`;
    enriched.finishText = formatClockTime(new Date(now + etaMs));
    return enriched;
  }

  renderSyncProgress(text, statusText, state) {
    this.lastProgressRenderAt = Date.now();
    this.setSyncStatus(statusText, text.replace(/\n/g, " | "));
    if (!this.syncUiQuiet) {
      this.showProgressModal(text, state);
    }
  }

  formatStatusProgressText(progress) {
    const parts = [];
    if (progress.total > 0) {
      const percent = Math.min(100, Math.floor((progress.current / progress.total) * 100));
      const fraction = progress.unit === "bytes"
        ? `${formatBytes(progress.current)} / ${formatBytes(progress.total)}`
        : `${progress.current}/${progress.total}`;
      parts.push(`DriveBridge ${fraction} (${percent}%)`);
      if (progress.etaText) {
        parts.push(`ETA ${progress.etaText}`);
      }
    } else {
      parts.push(`DriveBridge ${progress.phase}`);
    }
    if (progress.totalItems > 0) {
      parts.push(`${progress.completedItems || 0}/${progress.totalItems} files`);
    }
    if (progress.etaText && !(progress.total > 0)) {
      parts.push(`ETA ${progress.etaText}`);
    }
    if (progress.action && progress.path) {
      const fileName = basename(progress.path);
      const tail = fileName.length > 42 ? `...${fileName.slice(-39)}` : fileName;
      parts.push(`${progress.action}: ${tail}`);
    } else if (progress.message) {
      parts.push(progress.message);
    }
    return parts.join(" | ");
  }

  formatProgressText(progress) {
    if (progress.total > 0) {
      const percent = Math.min(100, Math.floor((progress.current / progress.total) * 100));
      const fraction = progress.unit === "bytes"
        ? `${formatBytes(progress.current)} / ${formatBytes(progress.total)}`
        : `${progress.current}/${progress.total}`;
      const lines = [
        `Overall: ${fraction} (${percent}%)`
      ];
      const timing = [];
      if (progress.totalItems > 0) {
        timing.push(`Files: ${progress.completedItems || 0} / ${progress.totalItems}`);
      }
      if (progress.elapsedText) {
        timing.push(`Elapsed: ${progress.elapsedText}`);
      }
      if (progress.etaText) {
        timing.push(`ETA: ${progress.etaText}`);
      }
      if (progress.finishText) {
        timing.push(`Finish around: ${progress.finishText}`);
      }
      if (timing.length) {
        lines.push(timing.join(" | "));
      }
      lines.push(`Phase: ${progress.phase}`);
      if (progress.action && progress.path) {
        lines.push(`${progress.action}: ${progress.path}`);
      }
      if (progress.message) {
        lines.push(progress.message);
      }
      return lines.join("\n");
    }
    const lines = [
      `DriveBridge ${progress.phase}`,
      progress.message || "Preparing..."
    ];
    if (progress.totalItems > 0) {
      lines.push(`Files: ${progress.completedItems || 0} / ${progress.totalItems}`);
    }
    if (progress.elapsedText || progress.etaText) {
      lines.push([
        progress.elapsedText ? `Elapsed: ${progress.elapsedText}` : "",
        progress.etaText ? `ETA: ${progress.etaText}` : ""
      ].filter(Boolean).join(" | "));
    }
    return lines.join("\n");
  }

  lastProgressForModal() {
    return this.currentProgressState || { current: 0, total: 0 };
  }

  setSyncStatus(message, fullMessage = message) {
    if (!this.statusBarItem) {
      return;
    }
    this.statusBarItem.setText(message);
    this.statusBarItem.setAttribute("title", fullMessage || "");
    this.statusBarItem.setAttribute("aria-label", fullMessage || "");
    this.statusBarItem.style.display = message ? "" : "none";
  }

  clearSyncStatus() {
    if (this.progressThrottleTimer) {
      window.clearTimeout(this.progressThrottleTimer);
      this.progressThrottleTimer = null;
    }
    this.pendingProgress = null;
    if (this.reviewCount > 0) {
      this.setSyncStatus(`DriveBridge: ${this.reviewCount} review`, `${this.reviewCount} DriveBridge conflict(s) need review.`);
    } else {
      this.setSyncStatus("");
    }
  }

  showProgressModal(message, progress) {
    if (this.progressCloseTimer) {
      window.clearTimeout(this.progressCloseTimer);
      this.progressCloseTimer = null;
    }
    if (!this.progressModal) {
      this.progressModal = new DriveBridgeProgressModal(this.app);
      this.progressModal.onClosed = () => {
        this.progressModal = null;
      };
      this.progressModal.open();
    }
    this.progressModal.update(message, progress ? this.enrichOverallProgress(progress) : progress);
  }

  scheduleProgressModalClose(delayMs) {
    if (this.progressCloseTimer) {
      window.clearTimeout(this.progressCloseTimer);
    }
    this.progressCloseTimer = window.setTimeout(() => {
      this.progressCloseTimer = null;
      if (this.progressModal) {
        this.progressModal.close();
        this.progressModal = null;
      }
    }, delayMs);
  }

  maxFileSizeBytes() {
    return Math.max(1, Number(this.settings.maxFileSizeMb) || DEFAULT_SETTINGS.maxFileSizeMb) * 1024 * 1024;
  }

  isMobileRuntime() {
    return Boolean(
      Platform.isMobile ||
      Platform.isIosApp ||
      Platform.isAndroidApp ||
      (typeof navigator !== "undefined" && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || ""))
    );
  }

  transferChunkBytes() {
    return this.isMobileRuntime() && this.settings.mobileLightweightMode !== false
      ? MOBILE_TRANSFER_CHUNK_BYTES
      : TRANSFER_CHUNK_BYTES;
  }

  downloadChunkBytes() {
    return this.isMobileRuntime() && this.settings.mobileLightweightMode !== false
      ? MOBILE_DOWNLOAD_CHUNK_BYTES
      : DOWNLOAD_CHUNK_BYTES;
  }

  isAppBackgrounded() {
    return Boolean(typeof document !== "undefined" && document.visibilityState === "hidden");
  }

  async waitForForegroundBeforeLargeTransfer(path) {
    if (!this.isMobileRuntime() || this.settings.mobileLightweightMode === false) {
      return;
    }
    let checkpointed = false;
    while (this.isAppBackgrounded()) {
      this.syncPausedForBackground = true;
      if (!checkpointed) {
        await this.safeFlushOperationJournal(true);
        await this.flushDirtyQueue();
        checkpointed = true;
      }
      this.updateTransferProgress("Paused", path, 0, 0, "Waiting for Obsidian to return to the foreground.");
      await sleep(500);
      this.assertCurrentRuntime();
    }
    this.syncPausedForBackground = false;
  }

  updateTransferProgress(phase, path, current, total, message = "") {
    const transfer = this.activeTransferProgress;
    if (transfer && transfer.totalBytes > 0) {
      const fraction = total > 0 ? Math.max(0, Math.min(1, current / total)) : 0;
      const entryProgress = Math.min(
        transfer.entryBytes,
        Math.max(transfer.transferredBytes || 0, Math.floor(transfer.entryBytes * fraction))
      );
      transfer.transferredBytes = entryProgress;
      this.updateSyncProgress({
        phase,
        current: Math.min(transfer.totalBytes, transfer.completedBytes + entryProgress),
        total: transfer.totalBytes,
        unit: "bytes",
        action: phase.toLowerCase(),
        path,
        message: message || `Current file: ${formatBytes(current)} / ${formatBytes(total)}`
      });
      return;
    }
    this.updateSyncProgress({
      phase,
      current,
      total,
      unit: "bytes",
      action: phase.toLowerCase(),
      path,
      message
    });
  }

  remoteDeleteTombstone(remoteItem) {
    return {
      deletedAt: new Date().toISOString(),
      remote: remoteItem ? {
        id: remoteItem.id,
        size: remoteItem.size,
        modifiedTime: remoteItem.modifiedTime,
        md5Checksum: remoteItem.md5Checksum || "",
        parentId: remoteItem.parentId || ""
      } : null
    };
  }

  mergeRemoteDeleteTombstones(previousDeleted, newDeleted, remoteState) {
    const now = Date.now();
    const merged = Object.assign({}, previousDeleted || {});
    for (const [path, tombstone] of Object.entries(newDeleted || {})) {
      const previous = merged[path];
      const previousTime = this.remoteDeleteTombstoneTime(previous, now);
      const nextTime = this.remoteDeleteTombstoneTime(tombstone, now);
      if (!previous ||
          !Number.isFinite(previousTime) ||
          (Number.isFinite(nextTime) && nextTime >= previousTime)) {
        merged[path] = tombstone;
      }
    }
    for (const path of Object.keys(merged)) {
      if (remoteState[path] || !this.remoteDeleteTombstoneIsFresh(merged[path], now)) {
        delete merged[path];
      }
    }
    return merged;
  }

  remoteDeleteTombstoneTime(tombstone, now = Date.now()) {
    const deletedAt = Date.parse(tombstone && tombstone.deletedAt || "");
    if (!Number.isFinite(deletedAt) || deletedAt > now + REMOTE_DELETE_CLOCK_SKEW_MS) {
      return NaN;
    }
    return Math.min(deletedAt, now);
  }

  remoteDeleteTombstoneIsFresh(tombstone, now = Date.now()) {
    const deletedAt = this.remoteDeleteTombstoneTime(tombstone, now);
    return Number.isFinite(deletedAt) && now - deletedAt <= REMOTE_DELETE_TOMBSTONE_RETENTION_MS;
  }

  localChangedAfterRemoteDeletion(localItem, tombstone) {
    const now = Date.now();
    const rawDeletedAt = Date.parse(tombstone && tombstone.deletedAt || "");
    if (Number.isFinite(rawDeletedAt) && rawDeletedAt > now) {
      return true;
    }
    const deletedAt = this.remoteDeleteTombstoneTime(tombstone, now);
    if (!Number.isFinite(deletedAt)) {
      return true;
    }
    return localItem && localItem.mtime > deletedAt + 2000;
  }

  snapshotFrom(localItem, remoteItem) {
    return {
      local: localItem ? { size: localItem.size, mtime: localItem.mtime, sha256: localItem.sha256 || "" } : null,
      remote: remoteItem ? {
        id: remoteItem.id,
        size: remoteItem.size,
        modifiedTime: remoteItem.modifiedTime,
        md5Checksum: remoteItem.md5Checksum || "",
        parentId: remoteItem.parentId || ""
      } : null
    };
  }

  formatPlanSummary(plan, dryRun, elapsedMs) {
    const lines = [
      dryRun ? "Preview only. No files changed." : "Planned real sync.",
      `DriveBridge version: ${this.manifest.version}`,
      `${dryRun ? "Completed" : "Planned"} at: ${formatLogDateTime(new Date())}`,
      `Elapsed: ${(elapsedMs / 1000).toFixed(1)}s`,
      `Mode: ${this.settings.syncMode}`,
      `Conflict handling: ${this.settings.conflictAction || DEFAULT_SETTINGS.conflictAction}`,
      `Protect modify threshold: ${this.settings.protectModifyPercentage ?? DEFAULT_SETTINGS.protectModifyPercentage}%`,
      `Upload: ${plan.stats.upload}`,
      `Download: ${plan.stats.download}`,
      `Move remote: ${plan.stats.moveRemote}`,
      `Conflicts: ${plan.stats.conflict}`,
      `Adopt unchanged: ${plan.stats.adopt}`,
      `Delete local: ${plan.stats.deleteLocal}`,
      `Delete remote: ${plan.stats.deleteRemote}`,
      `Skipped: ${plan.stats.skip}`
    ];
    const notable = plan.entries
      .filter((entry) => entry.action !== "skip" && entry.action !== "adopt")
      .slice(0, 20)
      .map((entry) => `- ${entry.action}: ${entry.path} (${entry.reason})`);
    const externalPaths = plan.entries.filter((entry) => isExternalFilePath(entry.path));
    if (externalPaths.length) {
      lines.push("", `External file paths skipped for manual review: ${externalPaths.length}`,
        ...externalPaths.slice(0, 20).map((entry) => `- ${entry.path}`));
    }
    if (notable.length) {
      lines.push("", "First planned changes:", ...notable);
    }
    return lines.join("\n");
  }

  formatExecutionSummary(executed, elapsedMs) {
    const errorCount = Number(executed.errorCount === undefined ? executed.errors.length : executed.errorCount);
    const skippedChangedCount = Number(executed.skippedChangedCount === undefined ? executed.skippedChanged.length : executed.skippedChangedCount);
    const skippedSafeCount = Number(executed.skippedSafeCount === undefined ? executed.skippedSafe.length : executed.skippedSafeCount);
    const incomplete = errorCount || skippedChangedCount || skippedSafeCount || executed.reviewItems.length;
    const lines = [
      `${incomplete ? "Completed with pending items" : "Completed"} in ${(elapsedMs / 1000).toFixed(1)}s`,
      `DriveBridge version: ${this.manifest.version}`,
      `Completed at: ${formatLogDateTime(new Date())}`,
      `Work attempted: ${formatBytes(executed.processedBytes || 0)} / ${formatBytes(executed.totalBytes || 0)} (completion, not success)`,
      `Uploaded: ${executed.stats.upload}`,
      `Downloaded: ${executed.stats.download}`,
      `Moved remote: ${executed.stats.moveRemote}`,
      `Conflicts: ${executed.stats.conflict}`,
      `Queued for review: ${executed.stats.review}`,
      `Adopted: ${executed.stats.adopt}`,
      `Deleted local: ${executed.stats.deleteLocal}`,
      `Deleted remote: ${executed.stats.deleteRemote}`,
      `Skipped: ${executed.stats.skip}`,
      `Errors: ${errorCount}`,
      `Changed-during-sync skips: ${skippedChangedCount}`,
      `Safety skips: ${skippedSafeCount}`
    ];
    if (executed.performance) {
      lines.push(
        `Drive API requests: ${executed.performance.driveRequests}`,
        `Reserved-ID batch requests: ${executed.performance.idReservationRequests}`,
        `Recovery-only lookups: ${executed.performance.recoveryLookups}`,
        `Duplicate guard preflight parents: ${executed.performance.duplicateGuardPreflightParents || 0}`,
        `Duplicate guard postflight parents: ${executed.performance.duplicateGuardPostflightParents || 0}`,
        `Duplicate creates self-healed: ${executed.performance.duplicateGuardSelfHealed || 0}`,
        `Remote snapshot writes: ${executed.performance.remoteSnapshotWrites}`,
        `Remote snapshot writes skipped: ${executed.performance.remoteSnapshotWriteSkipped}`,
        `Remote snapshot conflict merges: ${executed.performance.remoteSnapshotConflictMerges}`,
        `Remote metadata batch requests: ${executed.performance.remoteMetadataBatchRequests || 0}`,
        `Drive Changes pages: ${executed.performance.driveChangesPages || 0}`,
        `Local full scans: ${executed.performance.localFullScans || 0}`,
        `Local dirty scans: ${executed.performance.localDirtyScans || 0}`,
        `Local hash cache hits: ${executed.performance.localHashCacheHits || 0}`,
        `Local snapshot writes: ${executed.performance.localSnapshotWrites || 0}`,
        `Local snapshot writes skipped: ${executed.performance.localSnapshotWriteSkipped || 0}`,
        `Remote state cache writes: ${executed.performance.remoteStateCacheWrites || 0}`,
        `Remote state cache writes skipped: ${executed.performance.remoteStateCacheWriteSkipped || 0}`
      );
    }
    if (executed.skippedChanged && executed.skippedChanged.length) {
      lines.push("", "Skipped because files changed before/during sync:", ...this.formatSkipLines(executed.skippedChanged, 20));
      lines.push("", `Full latest run details are saved in ${SYNC_DETAIL_FILE}.`);
    }
    if (executed.skippedSafe && executed.skippedSafe.length) {
      lines.push("", "Skipped for manual review:", ...this.formatSkipLines(executed.skippedSafe, 20));
      lines.push("", "These files were not auto-resolved because doing so could create heavy or unsafe conflict work.");
      lines.push("", `Full latest run details are saved in ${SYNC_DETAIL_FILE}.`);
    }
    if (executed.reviewItems && executed.reviewItems.length) {
      lines.push("", "Queued for BAS-style conflict review:", ...executed.reviewItems.slice(0, 20).map((item) => `- ${item.path} (${item.reason})`));
      if (executed.reviewItems.length > 20) {
        lines.push(`...and ${executed.reviewItems.length - 20} more conflict(s).`);
      }
    }
    if (executed.errors.length) {
      lines.push("", "Error details:", ...this.formatErrorLines(executed.errors, 20));
      lines.push("", `Full latest run details are saved in ${SYNC_DETAIL_FILE}.`);
    }
    return lines.join("\n");
  }

  formatFatalErrorSummary(error, elapsedMs) {
    return [
      `Failed after ${(elapsedMs / 1000).toFixed(1)}s`,
      `Stopped at: ${formatLogDateTime(new Date())}`,
      "",
      "Error details:",
      ...this.formatErrorLines([error], 1),
      "",
      `Latest failure details are saved in ${JOURNAL_FILE}.`
    ].join("\n");
  }

  formatErrorModalMessage(title, errors) {
    return [
      title,
      `Logged at: ${formatLogDateTime(new Date())}`,
      "",
      ...this.formatErrorLines(errors, 3),
      "",
      `Also saved in ${JOURNAL_FILE} and shown in DriveBridge settings.`
    ].join("\n");
  }

  formatErrorLines(errors, limit) {
    const visible = errors.slice(0, limit).map((error, index) => {
      const line = `${index + 1}. ${error.action}: ${error.path}`;
      const code = error.code || ui("not provided", "コードなし");
      const http = error.status ? `\n   HTTP status: ${error.status}` : "";
      const cause = error.causeCode ? `\n   Cause code: ${error.causeCode}` : "";
      const detail = error.guardReason ? `\n   ${ui("Assessment", "判定")}: ${error.guardReason}` : "";
      const message = isJapanese() && error.code === "DRIVEBRIDGE_LARGE_DELETE" ? "大量削除を検知したため、同期を停止しました。" :
        isJapanese() && error.code === "DRIVEBRIDGE_DELETE_PLAN_CHANGED" ? "確認中に同期計画が変わったため、変更を実行せず停止しました。" : error.message;
      return `${line}\n   ${ui("Time", "時刻")}: ${error.time || "unknown"}\n   ${ui("Code", "コード")}: ${code}${http}${cause}\n   ${ui("Error", "エラー")}: ${message}${detail}\n   ${ui("Next step", "対処")}: ${this.errorGuidance(error)}`;
    });
    const remaining = errors.length - visible.length;
    if (remaining > 0) {
      visible.push(`...and ${remaining} more error(s).`);
    }
    return visible;
  }

  errorRecord(entry, err) {
    return {
      path: entry.path || "",
      action: entry.action || "",
      message: err && err.message ? err.message : String(err),
      name: err && err.name ? err.name : "",
      code: err && err.code ? err.code : "",
      status: err && Number.isInteger(err.status) ? err.status : null,
      causeCode: err && err.cause && err.cause.code ? String(err.cause.code) : "",
      guardReason: err && err.guardReason ? err.guardReason : "",
      time: new Date().toISOString()
    };
  }

  errorGuidance(error) {
    if (error.code === "DRIVEBRIDGE_LARGE_DELETE") return ui("Review the files and approve only if the deletions are intended.", "削除対象を確認し、意図した削除の場合だけ承認してください。");
    if (error.code === "DRIVEBRIDGE_DELETE_PLAN_CHANGED") return ui("The plan changed during review. Run sync again and review the new plan.", "確認中に計画が変わりました。再度同期して新しい対象を確認してください。");
    if (error.code === "DRIVEBRIDGE_NETWORK_ERROR") return ui("Check your connection and try again.", "通信状態を確認し、再試行してください。");
    if (error.status === 401) return ui("Check your Google Drive authorization.", "Google Driveの認証状態を確認してください。");
    if (error.status === 403) return ui("Check the Google Drive response and access permissions.", "Google Driveの応答内容とアクセス権を確認してください。");
    if (error.status === 429) return ui("Requests are rate-limited. Wait and try again.", "リクエストが制限されています。時間をおいて再試行してください。");
    if (error.status >= 500) return ui("Check the Google Drive response and try again later.", "Google Driveの応答を確認し、時間をおいて再試行してください。");
    return ui("Check the action, path, error details and sync log.", "上記の処理・対象・エラー内容と同期ログを確認してください。");
  }

  isNetworkFailure(error) {
    const seen = new Set();
    let current = error;
    while (current && (typeof current === "object" || typeof current === "function") && !seen.has(current)) {
      if (current.code === "DRIVEBRIDGE_NETWORK_ERROR") {
        return true;
      }
      seen.add(current);
      current = current.cause;
    }
    return false;
  }

  skipRecord(entry, err) {
    return {
      path: entry.path || "",
      action: entry.action || "",
      reason: err && err.message ? err.message : String(err),
      side: err && err.side ? err.side : "",
      details: err && err.details ? err.details : "",
      time: new Date().toISOString()
    };
  }

  formatSkipLines(skipped, limit) {
    const visible = skipped.slice(0, limit).map((item, index) => {
      const line = `${index + 1}. ${item.action}: ${item.path}`;
      const details = item.details ? `\n   Details: ${item.details}` : "";
      return `${line}\n   Side: ${item.side || "unknown"}\n   Reason: ${item.reason}${details}`;
    });
    const remaining = skipped.length - visible.length;
    if (remaining > 0) {
      visible.push(`...and ${remaining} more skipped file(s).`);
    }
    return visible;
  }
};

class DriveBridgeLargeDeleteModal extends Modal {
  constructor(app, entries, plan, guardReason, resolve) {
    super(app);
    this.entries = entries;
    this.plan = plan;
    this.guardReason = guardReason;
    this.resolve = resolve;
    this.approved = false;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    const localCount = this.entries.filter((entry) => entry.action === "deleteLocal").length;
    const remoteCount = this.entries.length - localCount;
    const otherCounts = {};
    for (const entry of this.plan.entries) {
      if (!["deleteLocal", "deleteRemote", "skip", "adopt"].includes(entry.action)) otherCounts[entry.action] = (otherCounts[entry.action] || 0) + 1;
    }
    contentEl.createEl("h2", { text: ui("Review large deletions", "大量削除の確認") });
    contentEl.createEl("p", { text: `${ui("Safeguard", "安全装置")}: DRIVEBRIDGE_LARGE_DELETE\n${this.guardReason}` });
    contentEl.createEl("p", { text: ui(`Deletion targets: this device ${localCount}; Google Drive ${remoteCount}. Google Drive files are moved to trash.`, `削除先: この端末 ${localCount} 件 / Google Drive ${remoteCount} 件。Google Drive側の削除はゴミ箱への移動です。`) });
    const otherText = Object.entries(otherCounts).map(([action, count]) => `${this.actionText(action)}: ${count}${ui("", " 件")}`).join(ui(", ", "、")) || ui("none", "なし");
    contentEl.createEl("p", { text: ui(`Other planned changes: ${otherText}. These will also run if you approve.`, `削除以外の同期予定: ${otherText}。承認すると、これらも同期されます。`) });
    contentEl.createEl("p", { text: ui("All deletion targets are listed below. Scroll to review every path and reason.", "以下は削除対象の全件です。スクロールしてパスと理由を確認してください。") });
    const list = contentEl.createEl("pre", { text: this.entries.map((entry, index) => `${index + 1}. ${entry.action === "deleteLocal" ? ui("This device", "この端末") : "Google Drive"}: ${entry.path}\n   ${ui("Reason", "理由")}: ${this.reasonText(entry.reason)}`).join("\n\n") });
    list.style.maxHeight = "25vh";
    list.style.overflow = "auto";
    list.style.whiteSpace = "pre-wrap";
    const buttons = contentEl.createDiv();
    const cancel = buttons.createEl("button", { text: ui("Cancel", "キャンセル") });
    cancel.addEventListener("click", () => this.close());
    const approve = buttons.createEl("button", { text: ui("Approve once and sync", "確認して今回だけ同期"), cls: "mod-warning" });
    approve.addEventListener("click", () => { this.approved = true; this.close(); });
    contentEl.createEl("p", { text: ui("Approval is not saved. The plan is checked again before sync.", "承認は保存されません。承認後に計画が変わっていないか再確認します。") });
  }

  onClose() {
    this.contentEl.empty();
    this.resolve(this.approved);
  }

  reasonText(reason) {
    if (reason === "local deletion detected") return ui("Deletion detected on this device", "この端末で削除されたと判定");
    if (reason === "remote deletion tombstone detected") return ui("Google Drive deletion record detected", "Google Drive側の削除記録を検出");
    return reason || ui("No further reason available", "理由の詳細なし");
  }

  actionText(action) {
    const labels = { upload: "アップロード", download: "ダウンロード", moveRemote: "Drive側の移動", conflict: "競合", review: "確認" };
    return isJapanese() && labels[action] ? labels[action] : action;
  }
}

class DriveBridgeProgressModal extends Modal {
  constructor(app) {
    super(app);
    this.message = "";
    this.progress = null;
    this.statusEl = null;
    this.progressEl = null;
    this.progressTextEl = null;
    this.onClosed = null;
    this.titleEl = null;
    this.footerEl = null;
    this.actionEl = null;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("drivebridge-progress-modal");
    this.titleEl = contentEl.createEl("h2", { text: this.titleForMessage(this.message) });
    this.progressEl = contentEl.createEl("progress", {
      cls: "drivebridge-progress-bar"
    });
    this.progressTextEl = contentEl.createEl("div", {
      cls: "drivebridge-progress-count"
    });
    this.statusEl = contentEl.createEl("pre", {
      text: displayText(this.message || "Starting..."),
      cls: "drivebridge-progress-message"
    });
    this.footerEl = contentEl.createEl("p", {
      text: this.footerForMessage(this.message),
      cls: "drivebridge-muted"
    });
    this.actionEl = contentEl.createDiv();
    this.updateProgressElements();
  }

  onClose() {
    const { contentEl } = this;
    contentEl.empty();
    if (this.onClosed) {
      this.onClosed();
    }
  }

  update(message, progress) {
    this.message = message;
    if (this.actionEl) this.actionEl.empty();
    if (progress) {
      this.progress = progress;
    }
    if (this.statusEl) {
      this.statusEl.setText(displayText(message));
    }
    if (this.titleEl) {
      this.titleEl.setText(this.titleForMessage(message));
    }
    if (this.footerEl) {
      this.footerEl.setText(this.footerForMessage(message));
    }
    this.updateProgressElements();
  }

  setReviewAction(callback) {
    if (!this.actionEl) return;
    this.actionEl.empty();
    const button = this.actionEl.createEl("button", { text: ui("Review deletions", "削除対象を確認"), cls: "mod-cta" });
    button.addEventListener("click", callback);
  }

  titleForMessage(message) {
    const text = String(message || "");
    if (text.includes("REPAIR REMOTE INDEX — QUEUED")) return ui("Repair is queued", "修復は実行待ちです");
    if (text.includes("REPAIR REMOTE INDEX — COMPLETE")) return ui("Repair complete", "修復が完了しました");
    if (text.includes("REPAIR REMOTE INDEX — STOPPED")) return ui("Repair stopped", "修復が停止しました");
    if (text.includes("REPAIR REMOTE INDEX") || text.includes("DriveBridge REPAIR")) return ui("Repair remote index", "リモート索引の修復");
    if (/sync completed with errors/i.test(text)) return ui("Normal sync completed with errors", "通常同期でエラーが発生しました");
    if (/Completed with pending items/i.test(text)) return ui("Normal sync completed with pending items", "通常同期は未処理項目を残して完了しました");
    if (/Sync complete\./i.test(text)) return ui("Normal sync complete", "通常同期が完了しました");
    if (/sync error \d+\. Continuing/i.test(text)) return ui("Normal sync is running with errors", "エラーが発生しましたが通常同期を続行中です");
    if (/DriveBridge failed\.|Failed after/i.test(text)) return ui("Normal sync stopped", "通常同期が停止しました");
    return ui("Normal sync is running", "通常同期を実行中");
  }

  footerForMessage(message) {
    const text = String(message || "");
    if (text.includes("QUEUED")) return ui("Repair will start automatically; keep Obsidian open.", "修復は自動で開始します。Obsidian を開いたままにしてください。");
    if (text.includes("COMPLETE")) return ui("Repair finished. You may continue with Normal Preview.", "修復が完了しました。通常プレビューに進めます。");
    if (text.includes("STOPPED")) return ui("Resolve the displayed cause before retrying Repair.", "表示された原因を解消してから修復を再試行してください。");
    if (text.includes("REPAIR REMOTE INDEX")) return ui("Keep Obsidian open. This is metadata Repair, not a normal backup.", "Obsidian を開いたままにしてください。これはメタデータの修復で、通常のバックアップではありません。");
    if (/sync completed with errors|Completed with pending items/i.test(text)) return ui("All planned work was attempted. Review the pending items before retrying.", "予定された処理を試行しました。再試行前に未処理項目を確認してください。");
    if (/Sync complete\./i.test(text)) return ui("Sync finished. You may continue editing notes.", "同期が完了しました。ノートを編集できます。");
    if (/DriveBridge failed\.|Failed after/i.test(text)) return ui("Sync stopped. Review the error and next steps.", "同期は停止しました。エラー内容と対処を確認してください。");
    return ui("Keep Obsidian open and avoid editing notes until this finishes.", "完了するまで Obsidian を開いたままにし、ノートの編集をお控えください。");
  }

  updateProgressElements() {
    if (!this.progressEl || !this.progressTextEl) {
      return;
    }
    const current = this.progress && this.progress.current ? this.progress.current : 0;
    const total = this.progress && this.progress.total ? this.progress.total : 0;
    const unit = this.progress && this.progress.unit ? this.progress.unit : "";
    if (total > 0) {
      const percent = Math.min(100, Math.floor((current / total) * 100));
      const fraction = unit === "bytes"
        ? `${formatBytes(current)} / ${formatBytes(total)}`
        : `${current}/${total}`;
      const details = [];
      if (this.progress.totalItems > 0) {
        details.push(ui(`Files ${this.progress.completedItems || 0}/${this.progress.totalItems}`, `ファイル ${this.progress.completedItems || 0}/${this.progress.totalItems}`));
      }
      if (this.progress.elapsedText) {
        details.push(ui(`Elapsed ${this.progress.elapsedText}`, `経過 ${this.progress.elapsedText}`));
      }
      if (this.progress.etaText) {
        const eta = this.progress.etaText === "Estimating..." ? ui("Estimating...", "計算中...") : this.progress.etaText === "Finalizing..." ? ui("Finalizing...", "最終処理中...") : this.progress.etaText === "Done" ? ui("Done", "完了") : this.progress.etaText;
        details.push(ui(`ETA ${eta}`, `残り ${eta}`));
      }
      if (this.progress.finishText) {
        details.push(`Finish around ${this.progress.finishText}`);
      }
      this.progressEl.style.display = "";
      this.progressTextEl.style.display = "";
      this.progressEl.max = total;
      this.progressEl.value = current;
      this.progressTextEl.setText(`${fraction} (${percent}%)${details.length ? `\n${details.join(" | ")}` : ""}`);
    } else {
      this.progressEl.style.display = "none";
      this.progressTextEl.style.display = "none";
    }
  }
}

class DriveBridgeConflictReviewModal extends Modal {
  constructor(app, plugin, queue) {
    super(app);
    this.plugin = plugin;
    this.queue = queue;
    this.selectedId = queue.items.length ? queue.items[0].id : "";
    this.checkedIds = new Set();
  }

  onOpen() {
    if (this.modalEl && this.modalEl.addClass) {
      this.modalEl.addClass("drivebridge-review-shell");
    }
    this.render();
  }

  onClose() {
    this.contentEl.empty();
  }

  async refreshQueue() {
    this.queue = await this.plugin.loadReviewQueue();
    const pendingIds = new Set(this.queue.items.map((item) => item.id));
    this.checkedIds = new Set(Array.from(this.checkedIds).filter((id) => pendingIds.has(id)));
    if (!this.queue.items.some((item) => item.id === this.selectedId)) {
      this.selectedId = this.queue.items.length ? this.queue.items[0].id : "";
    }
    this.render();
  }

  render() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("drivebridge-review-modal");
    contentEl.createEl("h2", { text: ui(`DriveBridge conflict review (${this.queue.items.length})`, `DriveBridge 競合の確認（${this.queue.items.length} 件）`) });
    if (!this.queue.items.length) {
      contentEl.createEl("p", { text: ui("No conflicts need review.", "確認が必要な競合はありません。"), cls: "drivebridge-muted" });
      return;
    }

    const resolvableItems = this.queue.items.filter((item) => item.type !== "duplicateRepair");
    const bulk = contentEl.createDiv({ cls: "drivebridge-review-bulk" });
    const selectAllLabel = bulk.createEl("label", { cls: "drivebridge-review-select-all" });
    const selectAll = selectAllLabel.createEl("input");
    selectAll.type = "checkbox";
    selectAll.checked = resolvableItems.length > 0 && resolvableItems.every((item) => this.checkedIds.has(item.id));
    selectAll.indeterminate = !selectAll.checked && resolvableItems.some((item) => this.checkedIds.has(item.id));
    selectAllLabel.createEl("span", { text: ui("Select all", "すべて選択") });
    selectAll.addEventListener("change", () => {
      this.checkedIds = selectAll.checked ? new Set(resolvableItems.map((item) => item.id)) : new Set();
      this.render();
    });
    bulk.createDiv({
      text: ui(`${this.checkedIds.size} selected`, `${this.checkedIds.size} 件選択中`),
      cls: "drivebridge-review-selection-count"
    });
    this.addBulkAction(bulk, ui("Use Local for selected", "選択項目に端末側を使用"), "keepLocal", this.checkedIds.size === 0);
    this.addBulkAction(bulk, ui("Use Drive for selected", "選択項目に Drive 側を使用"), "keepRemote", this.checkedIds.size === 0);

    const layout = contentEl.createDiv({ cls: "drivebridge-review-layout" });
    const list = layout.createDiv({ cls: "drivebridge-review-list" });
    const detail = layout.createDiv({ cls: "drivebridge-review-detail" });
    for (const item of this.queue.items) {
      const row = list.createDiv({
        cls: `drivebridge-review-row${item.id === this.selectedId ? " is-selected" : ""}`
      });
      if (item.type !== "duplicateRepair") {
        const checkbox = row.createEl("input", { cls: "drivebridge-review-checkbox" });
        checkbox.type = "checkbox";
        checkbox.checked = this.checkedIds.has(item.id);
        checkbox.setAttribute("aria-label", `Select ${item.path}`);
        checkbox.addEventListener("change", () => {
          if (checkbox.checked) this.checkedIds.add(item.id);
          else this.checkedIds.delete(item.id);
          this.render();
        });
      } else {
        row.createDiv({ cls: "drivebridge-review-checkbox-spacer" });
      }
      const button = row.createEl("button", { cls: "drivebridge-review-item" });
      button.createDiv({ text: item.path, cls: "drivebridge-review-path" });
      button.createDiv({ text: item.reason, cls: "drivebridge-muted" });
      button.addEventListener("click", () => {
        this.selectedId = item.id;
        this.render();
      });
    }

    const selected = this.queue.items.find((item) => item.id === this.selectedId) || this.queue.items[0];
    detail.createEl("h3", { text: selected.path });
    detail.createEl("p", { text: selected.reason, cls: "drivebridge-muted" });
    const compare = detail.createDiv({ cls: "drivebridge-review-compare" });
    this.renderSide(compare, ui("Local", "この端末"), selected.local);
    this.renderSide(compare, "Google Drive", selected.remote);
    if (selected.type === "duplicateRepair") {
      detail.createEl("p", {
        text: `${(selected.remoteCandidates || []).length} Drive candidates. Automatic selection is disabled because content or folder identity is ambiguous. Use Duplicate-aware repair Preview again after renaming or reviewing the candidates in Google Drive.`,
        cls: "drivebridge-muted"
      });
      const deferOnly = detail.createDiv({ cls: "drivebridge-review-actions" });
      const defer = deferOnly.createEl("button", { text: ui("Defer", "保留") });
      defer.addEventListener("click", () => this.close());
      return;
    }
    detail.createEl("p", {
      text: ui("Use Local / Use Drive permanently discards the other version after rechecking both sides. Only Keep both creates a conflict copy.", "端末側または Drive 側を使用すると、両側を再確認した後、選ばなかった版は完全に破棄されます。競合コピーを残すには「両方を保持」を選んでください。"),
      cls: "drivebridge-muted"
    });
    const actions = detail.createDiv({ cls: "drivebridge-review-actions" });
    this.addAction(actions, ui("Use Local", "端末側を使用"), "keepLocal", selected.id, true);
    this.addAction(actions, ui("Use Drive", "Drive 側を使用"), "keepRemote", selected.id, false);
    this.addAction(actions, ui("Keep both (Local canonical)", "両方を保持（端末側を優先）"), "keepBoth", selected.id, false);
    const defer = actions.createEl("button", { text: ui("Defer", "保留") });
    defer.addEventListener("click", () => this.close());
  }

  renderSide(parent, title, info) {
    const card = parent.createDiv({ cls: "drivebridge-review-side" });
    card.createEl("h4", { text: title });
    if (!info) {
      card.createEl("p", { text: ui("Missing", "存在しません"), cls: "drivebridge-muted" });
      return;
    }
    card.createEl("div", { text: `${ui("Size", "サイズ")}: ${formatBytes(info.size || 0)}` });
    if (info.mtime) {
      card.createEl("div", { text: `${ui("Modified", "更新日時")}: ${new Date(info.mtime).toLocaleString()}` });
    }
    if (info.modifiedTime) {
      card.createEl("div", { text: `${ui("Modified", "更新日時")}: ${new Date(info.modifiedTime).toLocaleString()}` });
    }
    const hash = info.sha256 || info.md5Checksum || "not available";
    card.createEl("div", { text: `Hash: ${hash}`, cls: "drivebridge-review-hash" });
  }

  addAction(parent, label, action, itemId, cta) {
    const button = parent.createEl("button", { text: label, cls: cta ? "mod-cta" : "" });
    button.addEventListener("click", async () => {
      if (action === "keepLocal" || action === "keepRemote") {
        const canonical = action === "keepLocal" ? "Local" : "Google Drive";
        const discarded = action === "keepLocal" ? "Google Drive" : "Local";
        const confirmed = window.confirm(ui(
          `Use ${canonical} as canonical?\n\nThe current ${discarded} version will be permanently discarded after both sides are rechecked. No conflict copy will be kept.`,
          `${action === "keepLocal" ? "端末側" : "Google Drive 側"}を正として使用しますか？\n\n両側を再確認した後、${action === "keepLocal" ? "Google Drive 側" : "端末側"}の版は完全に破棄されます。競合コピーは残りません。`
        ));
        if (!confirmed) return;
      }
      const buttons = Array.from(parent.querySelectorAll("button"));
      buttons.forEach((candidate) => { candidate.disabled = true; });
      try {
        await this.plugin.resolveReviewItem(itemId, action);
        await this.refreshQueue();
      } catch (err) {
        new Notice(err && err.message ? err.message : String(err), 10000);
        buttons.forEach((candidate) => { candidate.disabled = false; });
      }
    });
  }

  addBulkAction(parent, label, action, disabled) {
    const button = parent.createEl("button", { text: label, cls: action === "keepLocal" ? "mod-cta" : "" });
    button.disabled = disabled;
    button.addEventListener("click", async () => {
      const selectedIds = this.queue.items
        .filter((item) => this.checkedIds.has(item.id) && item.type !== "duplicateRepair")
        .map((item) => item.id);
      if (!selectedIds.length) return;
      const canonical = action === "keepLocal" ? "Local" : "Google Drive";
      const confirmed = window.confirm(ui(
        `Use ${canonical} as canonical for ${selectedIds.length} selected conflict(s)?\n\nEach other version will be permanently discarded. No conflict copies will be kept. Both sides are rechecked before every change.`,
        `選択した ${selectedIds.length} 件の競合について${action === "keepLocal" ? "端末側" : "Google Drive 側"}を正として使用しますか？\n\nそれぞれ反対側の版は完全に破棄され、競合コピーは残りません。各変更前に両側を再確認します。`
      ));
      if (!confirmed) return;

      const controls = Array.from(this.contentEl.querySelectorAll("button, input"));
      controls.forEach((control) => { control.disabled = true; });
      try {
        const result = await this.plugin.resolveReviewItems(selectedIds, action);
        const resolvedIds = new Set(result.resolved.map((item) => item.id));
        this.checkedIds = new Set(Array.from(this.checkedIds).filter((id) => !resolvedIds.has(id)));
        await this.refreshQueue();
        if (result.failed.length) {
          const examples = result.failed.slice(0, 3).map((failure) => failure.message).join("\n");
          new Notice(
            `Resolved ${result.resolved.length}; ${result.failed.length} failed and remain pending.\n${examples}`,
            12000
          );
        } else {
          new Notice(`DriveBridge resolved ${result.resolved.length} selected conflict(s) using ${canonical}.`);
        }
      } catch (err) {
        new Notice(err && err.message ? err.message : String(err), 10000);
        controls.forEach((control) => { control.disabled = false; });
      }
    });
  }
}

class DriveBridgeSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("drivebridge-settings");
    containerEl.createEl("h2", { text: "DriveBridge for Obsidian" });

    new Setting(containerEl)
      .setName(ui("OAuth Client ID", "OAuth クライアント ID"))
      .setDesc(ui("OAuth client ID created in Google Cloud Console.", "Google Cloud Console で作成した OAuth クライアント ID。"))
      .addText((text) => text
        .setPlaceholder("client-id.apps.googleusercontent.com")
        .setValue(this.plugin.settings.clientId)
        .onChange(async (value) => {
          this.plugin.settings.clientId = value.trim();
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("OAuth Client Secret", "OAuth クライアントシークレット"))
      .setDesc(ui("Enter this only if your OAuth client type requires a client secret.", "利用する OAuth クライアントでシークレットが必要な場合のみ入力します。"))
      .addText((text) => {
        text.inputEl.type = "password";
        text.setValue(this.plugin.settings.clientSecret)
          .onChange(async (value) => {
            this.plugin.settings.clientSecret = value.trim();
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(ui("Root folder name", "ルートフォルダ名"))
      .setDesc(ui("Google Drive folder name used as the remote vault root.", "Google Drive の同期先ルートフォルダ名。"))
      .addText((text) => text
        .setValue(this.plugin.settings.rootFolderName)
        .onChange(async (value) => {
          const nextName = value.trim() || DEFAULT_SETTINGS.rootFolderName;
          if (nextName !== this.plugin.settings.rootFolderName) {
            this.plugin.settings.rootFolderName = nextName;
            this.plugin.settings.rootFolderId = "";
            this.plugin.settings.duplicateGuardRootChanged = true;
            await this.plugin.saveSettings();
          }
        }));

    new Setting(containerEl)
      .setName(ui("Sync mode", "同期モード"))
      .setDesc(ui("Use bidirectional for normal sync. Push-only and pull-only are useful for first-time migration.", "通常は双方向を使用します。アップロード専用・ダウンロード専用は初回移行時に便利です。"))
      .addDropdown((dropdown) => dropdown
        .addOption("bidirectional", ui("Bidirectional", "双方向"))
        .addOption("push", ui("Push local to Drive", "端末から Drive へ"))
        .addOption("pull", ui("Pull Drive to local", "Drive から端末へ"))
        .setValue(this.plugin.settings.syncMode)
        .onChange(async (value) => {
          this.plugin.settings.syncMode = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Preview by default", "通常はプレビューする"))
      .setDesc(ui("Commands and automatic sync create a plan without modifying files by default.", "コマンドと自動同期は、通常はファイルを変更せず計画を表示します。"))
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.dryRunDefault)
        .onChange(async (value) => {
          this.plugin.settings.dryRunDefault = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Safe initial sync", "初回同期の安全保護"))
      .setDesc(ui("Blocks real sync without explicit approval when both sides contain files and no initial snapshot exists.", "両側にファイルがあり初回の同期記録がない場合、明示的に承認するまで実同期を停止します。"))
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.safeInitialSync)
        .onChange(async (value) => {
          this.plugin.settings.safeInitialSync = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Allow first real sync once", "初回の実同期を一度だけ許可"))
      .setDesc(ui("Allow one first real sync after you have reviewed the preview result.", "プレビューの内容を確認した後、初回の実同期を一度だけ許可します。"))
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.allowFirstRealSync)
        .onChange(async (value) => {
          this.plugin.settings.allowFirstRealSync = value;
          this.plugin.settings.approvedFirstSyncDigest = value ? (this.plugin.settings.lastPreviewDigest || "") : "";
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Sync deletes", "削除を同期"))
      .setDesc(ui("Move files deleted on one side to the trash on the other side. Keeping this off is recommended at first.", "片側で削除されたファイルをもう片側のゴミ箱へ移動します。最初はオフを推奨します。"))
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.syncDeletes)
        .onChange(async (value) => {
          this.plugin.settings.syncDeletes = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Conflict handling", "競合の処理"))
      .setDesc(ui("Manual review queues conflicts without blocking other safe files. Automatic modes remain available for advanced use.", "手動確認では競合を保留し、他の安全なファイルの同期を続けます。上級者向けに自動処理も選べます。"))
      .addDropdown((dropdown) => dropdown
        .addOption("manualReview", ui("Manual review (recommended)", "手動で確認（推奨）"))
        .addOption("newerWithBackup", ui("Keep newest, backup older", "新しい方を使用し古い方をバックアップ"))
        .addOption("keepLocalWithBackup", ui("Keep local, backup remote", "端末側を使用し Drive 側をバックアップ"))
        .addOption("keepRemoteWithBackup", ui("Keep remote, backup local", "Drive 側を使用し端末側をバックアップ"))
        .addOption("keepBothLocalWins", ui("Keep both, local wins", "両方を保持し端末側を優先"))
        .setValue(this.plugin.settings.conflictAction || DEFAULT_SETTINGS.conflictAction)
        .onChange(async (value) => {
          this.plugin.settings.conflictAction = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Protect modify percentage", "変更件数の保護しきい値（%）"))
      .setDesc(ui("Abort real sync if more than this percentage of local files would change/delete. Set 100 to disable.", "端末側ファイルの変更・削除予定がこの割合を超えると実同期を停止します。100 で無効。"))
      .addText((text) => text
        .setPlaceholder("40")
        .setValue(String(this.plugin.settings.protectModifyPercentage ?? DEFAULT_SETTINGS.protectModifyPercentage))
        .onChange(async (value) => {
          this.plugin.settings.protectModifyPercentage = Math.max(0, Math.min(100, Number(value) || DEFAULT_SETTINGS.protectModifyPercentage));
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Root folder ID", "ルートフォルダ ID"))
      .setDesc(ui("Optional advanced override. Use this to pin DriveBridge to one Google Drive folder when duplicate folder names exist.", "上級者向けの任意設定。同名フォルダが複数ある場合に同期先を固定します。"))
      .addText((text) => text
        .setPlaceholder(ui("Google Drive folder ID", "Google Drive フォルダ ID"))
        .setValue(this.plugin.settings.rootFolderId)
        .onChange(async (value) => {
          const nextId = value.trim();
          if (nextId !== this.plugin.settings.rootFolderId) {
            this.plugin.settings.rootFolderId = nextId;
            this.plugin.settings.duplicateGuardRootChanged = true;
            await this.plugin.saveSettings();
          }
        }));

    new Setting(containerEl)
      .setName(ui("Duplicate guard", "重複作成の保護"))
      .setDesc(ui("Auto protects only new Drive creates: a lone create uses small exact-name pre/post checks, while batches share parent scans. Strict refreshes the parent before every create. Existing-file updates and unchanged syncs add no guard requests; Off is fastest but less safe.", "自動では新規作成時のみ重複を確認します。厳密では各作成前に親フォルダを再確認します。オフは高速ですが安全性が下がります。"))
      .addDropdown((dropdown) => dropdown
        .addOption("auto", ui("Auto", "自動"))
        .addOption("strict", ui("Strict", "厳密"))
        .addOption("off", ui("Off", "オフ"))
        .setValue(this.plugin.settings.duplicateGuardMode || DEFAULT_SETTINGS.duplicateGuardMode)
        .onChange(async (value) => {
          this.plugin.settings.duplicateGuardMode = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Obsidian config sync", "Obsidian 設定の同期"))
      .setDesc(ui("Off excludes .obsidian. Safe syncs themes, snippets, hotkeys, plugin files, and selected config while always excluding tokens, plugin data, workspaces, and DriveBridge state.", "オフでは .obsidian を除外します。安全な設定のみではテーマ、スニペット、ホットキー、プラグインなどを同期し、トークンやプラグインデータ等は除外します。"))
      .addDropdown((dropdown) => dropdown
        .addOption("off", ui("Off", "オフ"))
        .addOption("safe", ui("Safe", "安全な設定のみ"))
        .setValue(this.plugin.settings.obsidianSyncMode || DEFAULT_SETTINGS.obsidianSyncMode)
        .onChange(async (value) => {
          this.plugin.settings.obsidianSyncMode = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Auto sync on startup", "起動時に自動同期"))
      .setDesc(ui("Run sync after Obsidian starts. If Preview by default is on, startup sync only creates a preview.", "Obsidian 起動後に同期します。通常はプレビューする設定がオンならプレビューのみ行います。"))
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.autoSyncOnStartup)
        .onChange(async (value) => {
          this.plugin.settings.autoSyncOnStartup = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Auto sync interval minutes", "自動同期間隔（分）"))
      .setDesc(ui("Set to 0 to disable. Restart Obsidian after changing this value.", "0 で無効。変更後は Obsidian を再起動してください。"))
      .addText((text) => text
        .setPlaceholder("0")
        .setValue(String(this.plugin.settings.autoSyncIntervalMinutes))
        .onChange(async (value) => {
          this.plugin.settings.autoSyncIntervalMinutes = Math.max(0, Number(value) || 0);
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Max file size MB", "最大ファイルサイズ（MB）"))
      .setDesc(ui("Files larger than this limit are skipped.", "この上限より大きいファイルはスキップします。"))
      .addText((text) => text
        .setPlaceholder("50")
        .setValue(String(this.plugin.settings.maxFileSizeMb))
        .onChange(async (value) => {
          this.plugin.settings.maxFileSizeMb = Math.max(1, Number(value) || DEFAULT_SETTINGS.maxFileSizeMb);
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Mobile lightweight mode", "モバイル軽量モード"))
      .setDesc(ui("Prioritize Markdown, use resumable/range transfers, batch work, throttle UI updates, and pause new large transfers while Obsidian is in the background.", "Markdown を優先し、転送の再開や分割、処理の分割を使用します。バックグラウンドでは新しい大容量転送を一時停止します。"))
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.mobileLightweightMode !== false)
        .onChange(async (value) => {
          this.plugin.settings.mobileLightweightMode = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Google Drive incremental changes", "Google Drive の差分取得"))
      .setDesc(ui("Use the Drive Changes API after a one-time bootstrap scan so normal sync reads only changed remote metadata.", "初回スキャン後は Drive Changes API を使い、変更されたメタデータだけを取得します。"))
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.driveChangesEnabled !== false)
        .onChange(async (value) => {
          this.plugin.settings.driveChangesEnabled = value;
          if (!value) {
            this.plugin.settings.driveChangesPageToken = "";
          }
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(ui("Excluded folders", "除外フォルダ"))
      .setDesc(ui("One vault-relative folder per line. Files below these folders stay local-only and are not uploaded, downloaded, or deleted remotely.", "Vault からの相対パスを1行に1つ入力します。配下のファイルは同期や Drive 側の削除対象になりません。"))
      .addTextArea((text) => {
        text.inputEl.rows = 4;
        text.inputEl.cols = 40;
        text.setPlaceholder("folder/to/keep-local")
          .setValue(this.plugin.settings.excludedFolders || "")
          .onChange(async (value) => {
            this.plugin.settings.excludedFolders = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(ui("Excluded patterns", "除外パターン"))
      .setDesc(ui("One pattern per line. `*` and `**` are supported. Excluded paths are local-only and are not uploaded, downloaded, or deleted remotely.", "1行に1パターンを入力します。`*` と `**` が使えます。除外対象は同期や Drive 側の削除対象になりません。"))
      .addTextArea((text) => {
        text.inputEl.rows = 8;
        text.inputEl.cols = 40;
        text.setValue(this.plugin.settings.excludedPatterns)
          .onChange(async (value) => {
            this.plugin.settings.excludedPatterns = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(ui("Authorize", "認証"))
      .setDesc(ui("Use Step 1 to get a code, complete Google authorization, then press Step 2.", "手順1でコードを取得し、Google で認証後、手順2を押します。"))
      .addButton((button) => button
        .setButtonText(ui("Step 1: Get code", "手順1: コードを取得"))
        .onClick(async () => {
          await runUiAction(() => this.plugin.startDeviceAuth());
          this.display();
        }))
      .addButton((button) => button
        .setButtonText(ui("Step 2: Finish", "手順2: 認証を完了"))
        .onClick(async () => {
          await runUiAction(() => this.plugin.finishDeviceAuth());
          this.display();
        }));

    if (this.plugin.settings.userCode) {
      containerEl.createEl("p", {
        text: `Open ${this.plugin.settings.verificationUrl} and enter ${this.plugin.settings.userCode}`,
        cls: "drivebridge-muted"
      });
    }

    new Setting(containerEl)
      .setName(ui("Sync", "同期"))
      .setDesc(ui("Preview does not modify files. Run sync applies the planned changes.", "プレビューはファイルを変更しません。同期実行で予定された変更を適用します。"))
      .addButton((button) => button
        .setButtonText(ui("Preview", "プレビュー"))
        .onClick(async () => {
          await this.plugin.previewSync();
          this.display();
        }))
      .addButton((button) => button
        .setButtonText(ui("Run sync", "同期を実行"))
        .setCta()
        .onClick(async () => {
          await this.plugin.syncNow({ dryRun: false });
          this.display();
        }));

    new Setting(containerEl)
      .setName(ui("Review large deletions", "大量削除の確認"))
      .setDesc(ui("Recheck and review the current plan after a large-delete stop. No changes are applied until you approve.", "同期が大量削除で止まったとき、現在の計画を読み直して対象を確認します。承認するまで変更は実行されません。"))
      .addButton((button) => button
        .setButtonText(ui("Review deletions", "削除対象を確認"))
        .onClick(async () => {
          await this.plugin.syncNow({ dryRun: false, reviewDeletesOnly: true });
          this.display();
        }));

    new Setting(containerEl)
      .setName(ui("Conflict review", "競合の確認"))
      .setDesc(ui(`${this.plugin.reviewCount || 0} conflict(s) are waiting. Other safe files continue syncing.`, `${this.plugin.reviewCount || 0} 件の競合が確認待ちです。他の安全なファイルは同期を続けます。`))
      .addButton((button) => button
        .setButtonText(ui("Open review", "確認画面を開く"))
        .setDisabled(!this.plugin.reviewCount)
        .onClick(async () => {
          await runUiAction(() => this.plugin.openConflictReview());
        }));

    new Setting(containerEl)
      .setName(ui("Repair remote index — not Normal sync", "リモート索引の修復（通常の同期ではありません）"))
      .setDesc(ui(`Use only when DriveBridge asks for index repair. This full-scans Google Drive metadata and rewrites ${REMOTE_SNAPSHOT_FILE}; it does not upload/download normal note files and is not the regular backup button. Wait for REPAIR COMPLETE before running Normal Preview and Normal sync.`, `DriveBridge から索引修復を求められた場合のみ使用します。Google Drive のメタデータ全体を走査し ${REMOTE_SNAPSHOT_FILE} を再作成します。通常のノートは転送しません。修復完了後に通常プレビューと同期を実行してください。`))
      .addButton((button) => button
        .setButtonText(ui("Start index repair", "索引の修復を開始"))
        .onClick(async () => {
          await runUiAction(() => this.plugin.rebuildRemoteSnapshotFromDrive());
          this.display();
        }));

    new Setting(containerEl)
      .setName(ui("Duplicate-aware repair", "重複を考慮した修復"))
      .setDesc(ui("Preview scans Google Drive only when requested. Apply moves only byte-identical extra files to Drive trash; ambiguous files and folders go to Manual Review.", "プレビューは要求時のみ Google Drive を走査します。適用時は内容が完全一致する余分なファイルだけをゴミ箱に移し、判断できないものは手動確認に回します。"))
      .addButton((button) => button
        .setButtonText(ui("1. Preview duplicates", "1. 重複をプレビュー"))
        .onClick(async () => {
          await runUiAction(() => this.plugin.scanDuplicateRepairPlan());
          this.display();
        }))
      .addButton((button) => button
        .setButtonText(ui("2. Apply safe repair", "2. 安全な修復を適用"))
        .setWarning()
        .onClick(async () => {
          await runUiAction(() => this.plugin.applyDuplicateRepairPlan());
          this.display();
        }));

    new Setting(containerEl)
      .setName(ui("Recovery", "復旧"))
      .setDesc(ui("Use in order after an interrupted sync. Safe resume defers deletes and automatic conflict writes, runs only safe operations, then asks you to review deferred actions in Normal Preview.", "同期が中断した場合に順番に使用します。安全な再開では削除と競合の自動書き込みを保留し、安全な操作だけ実行します。"));

    const recoveryButtonsEl = containerEl.createDiv({ cls: "drivebridge-recovery-flow" });
    this.addRecoveryButton(recoveryButtonsEl, ui("1. Preview recovery", "1. 復旧をプレビュー"), false, async () => {
      await runUiAction(() => this.plugin.previewRecovery());
      this.display();
    });
    this.addRecoveryButton(recoveryButtonsEl, ui("2. Discard partial downloads", "2. 部分ダウンロードを破棄"), false, async () => {
      await runUiAction(() => this.plugin.discardPartialDownloads());
      this.display();
    });
    this.addRecoveryButton(recoveryButtonsEl, ui("3. Normal Preview", "3. 通常プレビュー"), !this.plugin.settings.recoveryPreviewSafe, async () => {
      await this.plugin.previewSync();
      this.display();
    });
    const resumeEnabled = this.plugin.settings.recoveryPreviewSafe &&
      Boolean(this.plugin.settings.recoveryPreviewRunId) &&
      this.plugin.settings.recoveryPlanPreviewRunId === this.plugin.settings.recoveryPreviewRunId &&
      Boolean(this.plugin.settings.recoveryPlanPreviewAt) &&
      this.plugin.settings.recoveryPlanPreviewSafe;
    this.addRecoveryButton(recoveryButtonsEl, ui("4. Resume safe operations", "4. 安全な操作を再開"), !resumeEnabled, async () => {
      await runUiAction(() => this.plugin.syncNow({ dryRun: false, recoveryResume: true }));
      this.display();
    }, true);

    if (this.plugin.settings.lastRecoverySummary) {
      containerEl.createEl("div", {
        text: displayText(this.plugin.settings.lastRecoverySummary),
        cls: "drivebridge-status"
      });
    }

    if (this.plugin.syncing && this.plugin.currentSyncProgress) {
      containerEl.createEl("div", {
        text: displayText(this.plugin.currentSyncProgress),
        cls: "drivebridge-status drivebridge-live-status"
      });
    }

    containerEl.createEl("div", {
      text: this.plugin.settings.lastSyncSummary ? displayText(this.plugin.settings.lastSyncSummary) : ui("No sync has run yet.", "同期はまだ実行されていません。"),
      cls: "drivebridge-status"
    });
  }

  addRecoveryButton(parentEl, text, disabled, onClick, cta = false) {
    const button = parentEl.createEl("button", {
      text,
      cls: cta ? "mod-cta" : ""
    });
    button.disabled = disabled;
    button.addEventListener("click", onClick);
  }
}

async function runUiAction(action) {
  try {
    await action();
  } catch (err) {
    const message = err && err.message ? err.message : String(err);
    new Notice(message);
    console.error("[drivebridge-obsidian-sync]", err);
  }
}

async function customFetch(url, options = {}) {
  const method = options.method || "GET";
  const headers = {};
  if (options.headers) {
    if (typeof options.headers.forEach === "function") {
      options.headers.forEach((value, key) => {
        headers[key] = value;
      });
    } else {
      Object.assign(headers, options.headers);
    }
  }
  let body = options.body;
  if (body instanceof URLSearchParams) {
    body = body.toString();
  }
  const requestParam = {
    url,
    method,
    headers,
    throw: false
  };
  if (body !== undefined) {
    if (ArrayBuffer.isView(body)) {
      requestParam.body = body.byteOffset === 0 && body.byteLength === body.buffer.byteLength
        ? body.buffer
        : body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength);
    } else {
      requestParam.body = body;
    }
  }
  const res = await requestUrl(requestParam);
  const responseHeaders = {};
  if (res.headers && typeof res.headers.forEach === "function") {
    res.headers.forEach((value, key) => {
      responseHeaders[String(key).toLowerCase()] = value;
    });
  } else {
    for (const [key, value] of Object.entries(res.headers || {})) {
      responseHeaders[String(key).toLowerCase()] = value;
    }
  }
  return {
    ok: res.status >= 200 && res.status < 300,
    status: res.status,
    statusText: `HTTP ${res.status}`,
    text: async () => res.text,
    json: async () => res.json,
    arrayBuffer: async () => res.arrayBuffer,
    headers: {
      get: (name) => responseHeaders[String(name || "").toLowerCase()] || null
    }
  };
}

async function parseJsonResponse(res) {
  const text = await res.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (err) {
      data = { raw: text };
    }
  }
  if (!res.ok) {
    const detail = data.error_description || (data.error && data.error.message) || data.error || res.statusText;
    const error = new Error(`HTTP ${res.status}: ${detail}`);
    error.status = res.status;
    error.responseData = data;
    throw error;
  }
  return data;
}

function formatDurationCompact(milliseconds) {
  const totalSeconds = Math.max(0, Math.round(Number(milliseconds || 0) / 1000));
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }
  const totalMinutes = Math.round(totalSeconds / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes}m`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
}

function formatClockTime(date) {
  const value = date instanceof Date ? date : new Date(date);
  return `${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(2, "0")}`;
}

function newEmptyStats() {
  return {
    upload: 0,
    download: 0,
    moveRemote: 0,
    conflict: 0,
    review: 0,
    adopt: 0,
    deleteLocal: 0,
    deleteRemote: 0,
    skip: 0,
    error: 0
  };
}

function parseDriveBatchMetadataResponse(text, contentType, expectedCount) {
  const boundaryMatch = String(contentType || "").match(/boundary="?([^";]+)"?/i);
  const boundary = boundaryMatch && boundaryMatch[1];
  if (!boundary) {
    throw new Error("Google Drive batch response did not include a multipart boundary.");
  }
  const results = Array.from({ length: expectedCount }, () => null);
  const parts = String(text || "").split(`--${boundary}`);
  let fallbackIndex = 0;
  for (const part of parts) {
    if (!/HTTP\/1\.[01]\s+\d{3}/i.test(part)) {
      continue;
    }
    const contentIdMatch = part.match(/Content-ID:\s*<?response-drivebridge-(\d+)>?/i) ||
      part.match(/Content-ID:\s*<?drivebridge-(\d+)>?/i);
    const index = contentIdMatch ? Number(contentIdMatch[1]) : fallbackIndex++;
    const statusMatch = part.match(/HTTP\/1\.[01]\s+(\d{3})/i);
    const status = statusMatch ? Number(statusMatch[1]) : 0;
    if (status === 404) {
      results[index] = null;
      continue;
    }
    if (status < 200 || status >= 300) {
      const error = new Error(`Google Drive batch metadata request failed with HTTP ${status || "unknown"}.`);
      error.status = status;
      throw error;
    }
    const bodyMatch = part.match(/\r?\n\r?\n(\{[\s\S]*\})\s*$/);
    if (!bodyMatch) {
      throw new Error("Google Drive batch metadata response contained an invalid JSON part.");
    }
    results[index] = JSON.parse(bodyMatch[1]);
  }
  return results;
}

function statsFromEntries(entries) {
  const stats = newEmptyStats();
  for (const entry of entries) {
    stats[entry.action] = (stats[entry.action] || 0) + 1;
  }
  return stats;
}

function remoteInfo(path, file) {
  return {
    id: file.id,
    name: file.name || basename(path),
    path,
    size: Number(file.size || 0),
    modifiedTime: file.modifiedTime,
    md5Checksum: file.md5Checksum || "",
    parentId: file.parentId || (file.parents && file.parents.length ? file.parents[0] : "")
  };
}

function normalizeRemoteState(value) {
  if (value && value.files && typeof value.files === "object") {
    return {
      files: value.files || {},
      deleted: value.deleted && typeof value.deleted === "object" ? value.deleted : {}
    };
  }
  return {
    files: value && typeof value === "object" ? value : {},
    deleted: {}
  };
}

function basename(path) {
  return path.split("/").pop();
}

function parentPath(path) {
  const parts = path.split("/");
  parts.pop();
  return parts.join("/");
}

function sameLocal(previous, current) {
  if (!previous || previous.size !== current.size) {
    return false;
  }
  if (previous.sha256 && current.sha256) {
    return previous.sha256 === current.sha256;
  }
  return Math.abs(previous.mtime - current.mtime) < 2000;
}

function jsonValuesEqual(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function sameRemote(previous, current) {
  return previous &&
    previous.size === current.size &&
    previous.modifiedTime === current.modifiedTime &&
    (previous.md5Checksum || "") === (current.md5Checksum || "");
}

function sameRemoteStrict(previous, current) {
  return Boolean(previous && current) &&
    (previous.id || "") === (current.id || "") &&
    (!previous.name || !current.name || previous.name === current.name) &&
    (!previous.parentId || !current.parentId || previous.parentId === current.parentId) &&
    sameRemote(previous, current);
}

function compareRemoteCreationOrder(left, right) {
  const leftTime = Date.parse(left && left.createdTime || "");
  const rightTime = Date.parse(right && right.createdTime || "");
  const normalizedLeft = Number.isFinite(leftTime) ? leftTime : Number.MAX_SAFE_INTEGER;
  const normalizedRight = Number.isFinite(rightTime) ? rightTime : Number.MAX_SAFE_INTEGER;
  if (normalizedLeft !== normalizedRight) {
    return normalizedLeft - normalizedRight;
  }
  return String(left && left.id || "").localeCompare(String(right && right.id || ""));
}

function sameDriveContentExact(left, right) {
  const leftMd5 = String(left && left.md5Checksum || "").toLowerCase();
  const rightMd5 = String(right && right.md5Checksum || "").toLowerCase();
  return Boolean(leftMd5) &&
    leftMd5 === rightMd5 &&
    Number(left && left.size || 0) === Number(right && right.size || 0);
}

function sameLocalStrict(previous, current) {
  if (!previous || !current || previous.size !== current.size || previous.mtime !== current.mtime) {
    return false;
  }
  if (previous.sha256 && current.sha256) {
    return previous.sha256 === current.sha256;
  }
  return true;
}

function validateSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    throw new Error(`${SNAPSHOT_FILE} must contain an object.`);
  }
  for (const [path, value] of Object.entries(snapshot)) {
    if (!path || !value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`${SNAPSHOT_FILE} contains an invalid entry for ${path || "(empty path)"}.`);
    }
    if (value.local !== null && value.local !== undefined && typeof value.local !== "object") {
      throw new Error(`${SNAPSHOT_FILE} contains invalid local metadata for ${path}.`);
    }
    if (value.remote !== null && value.remote !== undefined && typeof value.remote !== "object") {
      throw new Error(`${SNAPSHOT_FILE} contains invalid remote metadata for ${path}.`);
    }
  }
}

function validateRemoteStateCache(value) {
  if (!value || value.version !== 2 ||
      typeof value.rootFolderId !== "string" || !value.rootFolderId ||
      typeof value.snapshotFileId !== "string" || !value.snapshotFileId ||
      typeof value.snapshotModifiedTime !== "string" || !value.snapshotModifiedTime ||
      !value.files || typeof value.files !== "object" || Array.isArray(value.files) ||
      !value.deleted || typeof value.deleted !== "object" || Array.isArray(value.deleted) ||
      !value.folders || typeof value.folders !== "object" || Array.isArray(value.folders) ||
      value.folderIndexComplete !== true) {
    throw new Error(`${REMOTE_STATE_CACHE_FILE} has an unsupported format.`);
  }
  for (const [path, remote] of Object.entries(value.files)) {
    if (!path || !remote || typeof remote !== "object" || Array.isArray(remote) ||
        typeof remote.id !== "string" || !remote.id) {
      throw new Error(`${REMOTE_STATE_CACHE_FILE} contains invalid remote metadata for ${path || "(empty path)"}.`);
    }
  }
  for (const [path, deleted] of Object.entries(value.deleted)) {
    if (!path || !deleted || typeof deleted !== "object" || Array.isArray(deleted)) {
      throw new Error(`${REMOTE_STATE_CACHE_FILE} contains an invalid tombstone for ${path || "(empty path)"}.`);
    }
  }
  for (const [id, path] of Object.entries(value.folders)) {
    if (!id || typeof path !== "string" || !path) {
      throw new Error(`${REMOTE_STATE_CACHE_FILE} contains an invalid folder index entry for ${id || "(empty id)"}.`);
    }
  }
}

function validateOperationJournal(journal) {
  if (!journal || typeof journal !== "object" || Array.isArray(journal) ||
      ![1, 2].includes(Number(journal.version)) ||
      typeof journal.runId !== "string" || !journal.runId ||
      !journal.operations || typeof journal.operations !== "object" || Array.isArray(journal.operations)) {
    throw new Error(`${OPERATION_JOURNAL_FILE} has an unsupported format.`);
  }
  for (const [path, operation] of Object.entries(journal.operations)) {
    if (!path || !operation || typeof operation !== "object" || Array.isArray(operation) ||
        operation.path !== path || typeof operation.action !== "string") {
      throw new Error(`${OPERATION_JOURNAL_FILE} contains an invalid operation for ${path || "(empty path)"}.`);
    }
  }
}

function validateReviewQueue(queue) {
  if (!queue || queue.version !== 1 || !Array.isArray(queue.items)) {
    throw new Error(`${REVIEW_QUEUE_FILE} has an unsupported format.`);
  }
  const ids = new Set();
  for (const [index, item] of queue.items.entries()) {
    if (!item || typeof item !== "object" || Array.isArray(item) ||
        typeof item.id !== "string" || !item.id || typeof item.path !== "string" || !item.path) {
      throw new Error(`${REVIEW_QUEUE_FILE} contains an invalid item at index ${index}.`);
    }
    if (ids.has(item.id)) {
      throw new Error(`${REVIEW_QUEUE_FILE} contains duplicate item id ${item.id}.`);
    }
    ids.add(item.id);
    for (const side of ["local", "remote"]) {
      if (item[side] !== null && item[side] !== undefined &&
          (typeof item[side] !== "object" || Array.isArray(item[side]))) {
        throw new Error(`${REVIEW_QUEUE_FILE} contains invalid ${side} metadata for ${item.path}.`);
      }
    }
  }
}

function reviewIdentityKey(path, localItem, remoteItem) {
  const value = JSON.stringify({
    path,
    local: localItem ? {
      size: localItem.size,
      mtime: localItem.mtime,
      sha256: localItem.sha256 || ""
    } : null,
    remote: remoteItem ? {
      id: remoteItem.id || "",
      size: remoteItem.size,
      modifiedTime: remoteItem.modifiedTime || "",
      md5Checksum: remoteItem.md5Checksum || ""
    } : null
  });
  return md5Hex(new TextEncoder().encode(value).buffer);
}

function planDigest(plan, context) {
  const entries = (plan.entries || []).map((entry) => ({
    path: entry.path,
    fromPath: entry.fromPath || "",
    action: entry.action,
    reason: entry.reason || "",
    local: context.local[entry.path] || null,
    remote: context.remote[entry.path] || null,
    fromRemote: entry.fromPath ? context.remote[entry.fromPath] || null : null
  }));
  return md5Hex(new TextEncoder().encode(JSON.stringify(entries)).buffer);
}

function randomId(length = 8) {
  const bytes = new Uint8Array(Math.max(4, length));
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, length);
}

function sameRemoteContent(previous, current) {
  if (!previous || !current || previous.size !== current.size) {
    return false;
  }
  if (previous.md5Checksum && current.md5Checksum) {
    return previous.md5Checksum === current.md5Checksum;
  }
  return sameRemote(previous, current);
}

function remoteDiffDetails(previous, current) {
  if (!previous) {
    return "planned remote missing";
  }
  if (!current) {
    return `current remote missing or trashed; planned id=${previous.id || ""}, size=${previous.size || 0}, md5=${previous.md5Checksum || ""}, modifiedTime=${previous.modifiedTime || ""}`;
  }
  const parts = [];
  if ((previous.id || "") !== (current.id || "")) {
    parts.push(`id planned=${previous.id || ""} current=${current.id || ""}`);
  }
  if (Number(previous.size || 0) !== Number(current.size || 0)) {
    parts.push(`size planned=${previous.size || 0} current=${current.size || 0}`);
  }
  if ((previous.md5Checksum || "") !== (current.md5Checksum || "")) {
    parts.push(`md5 planned=${previous.md5Checksum || ""} current=${current.md5Checksum || ""}`);
  }
  if ((previous.modifiedTime || "") !== (current.modifiedTime || "")) {
    parts.push(`modifiedTime planned=${previous.modifiedTime || ""} current=${current.modifiedTime || ""}`);
  }
  if ((previous.parentId || "") !== (current.parentId || "")) {
    parts.push(`parentId planned=${previous.parentId || ""} current=${current.parentId || ""}`);
  }
  return parts.length ? parts.join("; ") : "remote metadata differs";
}

function sameSize(localItem, remoteItem) {
  return localItem && remoteItem && localItem.size === remoteItem.size;
}

function moveSignatureFromSnapshot(snapshot) {
  if (!snapshot) {
    return "";
  }
  if (snapshot.local && snapshot.local.sha256) {
    return `sha256:${snapshot.local.size}:${snapshot.local.sha256}`;
  }
  if (snapshot.remote && snapshot.remote.md5Checksum) {
    return `md5:${snapshot.remote.size}:${snapshot.remote.md5Checksum.toLowerCase()}`;
  }
  return "";
}

function isLargeBinaryPath(path) {
  const dot = path.lastIndexOf(".");
  if (dot < 0) {
    return false;
  }
  return LARGE_BINARY_EXTENSIONS.has(path.slice(dot).toLowerCase());
}

function formatBytes(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = value;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  if (unitIndex === 0) {
    return `${Math.round(size)} ${units[unitIndex]}`;
  }
  return `${size.toFixed(size >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}

function md5Hex(data) {
  const input = data instanceof ArrayBuffer
    ? new Uint8Array(data)
    : new Uint8Array(data.buffer, data.byteOffset || 0, data.byteLength);
  const originalLength = input.length;
  const paddedLength = (((originalLength + 8) >> 6) + 1) << 6;
  const bytes = new Uint8Array(paddedLength);
  bytes.set(input);
  bytes[originalLength] = 0x80;
  const bitLength = originalLength * 8;
  for (let i = 0; i < 8; i++) {
    bytes[paddedLength - 8 + i] = Math.floor(bitLength / Math.pow(2, 8 * i)) & 0xff;
  }

  let a = 0x67452301;
  let b = 0xefcdab89;
  let c = 0x98badcfe;
  let d = 0x10325476;
  const shifts = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
  ];
  const constants = Array.from({ length: 64 }, (_, i) => {
    return Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
  });

  for (let offset = 0; offset < bytes.length; offset += 64) {
    const words = new Array(16);
    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      words[i] = bytes[j] | (bytes[j + 1] << 8) | (bytes[j + 2] << 16) | (bytes[j + 3] << 24);
    }
    let aa = a;
    let bb = b;
    let cc = c;
    let dd = d;
    for (let i = 0; i < 64; i++) {
      let f;
      let g;
      if (i < 16) {
        f = (bb & cc) | (~bb & dd);
        g = i;
      } else if (i < 32) {
        f = (dd & bb) | (~dd & cc);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = bb ^ cc ^ dd;
        g = (3 * i + 5) % 16;
      } else {
        f = cc ^ (bb | ~dd);
        g = (7 * i) % 16;
      }
      const temp = dd;
      dd = cc;
      cc = bb;
      const sum = (aa + f + constants[i] + words[g]) >>> 0;
      bb = (bb + leftRotate(sum, shifts[i])) >>> 0;
      aa = temp;
    }
    a = (a + aa) >>> 0;
    b = (b + bb) >>> 0;
    c = (c + cc) >>> 0;
    d = (d + dd) >>> 0;
  }
  return [a, b, c, d].map(wordToLittleEndianHex).join("");
}

function leftRotate(value, shift) {
  return ((value << shift) | (value >>> (32 - shift))) >>> 0;
}

function wordToLittleEndianHex(value) {
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += ((value >>> (i * 8)) & 0xff).toString(16).padStart(2, "0");
  }
  return out;
}

function shouldHashLocalFile(path, size) {
  if (size > LOCAL_HASH_MAX_BYTES) {
    return false;
  }
  const lower = path.toLowerCase();
  const slash = lower.lastIndexOf("/");
  const dot = lower.lastIndexOf(".");
  if (dot <= slash) {
    return false;
  }
  return HASHED_LOCAL_EXTENSIONS.has(lower.slice(dot));
}

function canReuseLocalHash(previous, current) {
  return Boolean(
    previous &&
    previous.sha256 &&
    previous.size === current.size &&
    previous.mtime === current.mtime
  );
}

async function sha256Hex(data) {
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}

function atomicJsonContentEquivalent(expected, actual) {
  if (actual === expected) {
    return true;
  }
  const normalizedExpected = normalizeAtomicJsonText(expected);
  const normalizedActual = normalizeAtomicJsonText(actual);
  if (normalizedActual === normalizedExpected) {
    return true;
  }
  try {
    return canonicalJsonString(JSON.parse(normalizedActual)) ===
      canonicalJsonString(JSON.parse(normalizedExpected));
  } catch (err) {
    return false;
  }
}

function normalizeAtomicJsonText(value) {
  return String(value || "")
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n");
}

function canonicalJsonString(value) {
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJsonString(item)).join(",")}]`;
  }
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => {
      return `${JSON.stringify(key)}:${canonicalJsonString(value[key])}`;
    }).join(",")}}`;
  }
  return JSON.stringify(value);
}

function isExternalFilePath(path) {
  return typeof path === "string" && /^(?:file:(?:\/|[a-z]:(?:[\\/]|$))|[a-z]:[\\/])/i.test(path);
}

function assertSafeRemoteName(name) {
  if (!name || name === "." || name === ".." || /[\/\\\x00-\x1f\x7f]/.test(name)) {
    throw new Error(`Unsafe Google Drive item name: ${JSON.stringify(name)}`);
  }
}

function isPrefixOfAnyPattern(path, patterns) {
  const normalizedPath = path.replace(/\\/g, "/");
  return patterns.some((pattern) => {
    const normalizedPattern = pattern.replace(/\\/g, "/");
    const wildcardIndex = normalizedPattern.search(/[*?]/);
    if (wildcardIndex >= 0) {
      const staticPrefix = normalizedPattern.slice(0, wildcardIndex);
      const staticFolder = staticPrefix.endsWith("/") ? staticPrefix.slice(0, -1) : staticPrefix;
      return normalizedPath === staticFolder ||
        normalizedPath.startsWith(staticPrefix) ||
        staticPrefix.startsWith(`${normalizedPath}/`);
    }
    return normalizedPattern === normalizedPath ||
      normalizedPattern.startsWith(`${normalizedPath}/`) ||
      globMatch(normalizedPattern, normalizedPath);
  });
}

function makeMultipartBody(boundary, metadata, bytes, mimeType) {
  const encoder = new TextEncoder();
  const before = encoder.encode(
    `--${boundary}\r\n` +
    "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}\r\n\r\n`
  );
  const after = encoder.encode(`\r\n--${boundary}--`);
  const body = new Uint8Array(before.length + bytes.byteLength + after.length);
  body.set(before, 0);
  body.set(new Uint8Array(bytes), before.length);
  body.set(after, before.length + bytes.byteLength);
  return body;
}

function getMimeType(path) {
  const lower = path.toLowerCase();
  if (lower.endsWith(".md")) return "text/markdown";
  if (lower.endsWith(".txt")) return "text/plain";
  if (lower.endsWith(".json")) return "application/json";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".pdf")) return "application/pdf";
  return "application/octet-stream";
}

function globMatch(pattern, path) {
  const normalizedPattern = pattern.replace(/\\/g, "/");
  const normalizedPath = path.replace(/\\/g, "/");
  const regex = new RegExp(`^${globToRegexSource(normalizedPattern)}$`);
  return regex.test(normalizedPath);
}

function patternLines(value) {
  return String(value || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function excludedFolderLines(value) {
  return patternLines(value)
    .map(normalizeVaultFolderPath)
    .filter(Boolean);
}

function normalizeVaultFolderPath(path) {
  return String(path || "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\/+$/, "")
    .trim();
}

function isInExcludedFolder(path, excludedFolders) {
  const normalizedPath = normalizeVaultFolderPath(path);
  if (!normalizedPath) {
    return false;
  }
  return excludedFolderLines(excludedFolders).some((folder) => {
    return normalizedPath === folder || normalizedPath.startsWith(`${folder}/`);
  });
}

function globToRegexSource(value) {
  let out = "";
  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    const next = value[i + 1];
    if (char === "*" && next === "*") {
      out += ".*";
      i++;
    } else if (char === "*") {
      out += "[^/]*";
    } else {
      out += char.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
    }
  }
  return out;
}

function escapeDriveQuery(value) {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function formatTimestamp(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate())
  ].join("") + "-" + [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join("");
}

function formatLogDateTime(date) {
  const pad = (value) => String(value).padStart(2, "0");
  const offsetMinutes = -date.getTimezoneOffset();
  const offsetSign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(offsetMinutes);
  const offsetHours = pad(Math.floor(absoluteOffset / 60));
  const offsetRemainder = pad(absoluteOffset % 60);
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate())
  ].join("-") + " " + [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join(":") + ` (UTC${offsetSign}${offsetHours}:${offsetRemainder})`;
}

function withDisplayLogTime(message, label = "Completed at", date = new Date()) {
  const text = String(message || "");
  if (/^(?:Completed|Stopped|Planned|Logged|Detected) at:/m.test(text)) {
    return text;
  }
  return `${text}\n${label}: ${formatLogDateTime(date)}`;
}

function latestJournalActivityAt(journal) {
  if (!journal) {
    return "";
  }
  const timestamps = [journal.startedAt, journal.completedAt];
  for (const operation of Object.values(journal.operations || {})) {
    timestamps.push(
      operation.startedAt,
      operation.completedAt,
      operation.error && operation.error.time
    );
  }
  const times = timestamps
    .filter(Boolean)
    .map((value) => Date.parse(value))
    .filter((value) => Number.isFinite(value));
  return times.length ? new Date(Math.max(...times)).toISOString() : "";
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function responseHeader(response, name) {
  if (!response || !response.headers) return "";
  if (typeof response.headers.get === "function") {
    return response.headers.get(name) || response.headers.get(name.toLowerCase()) || "";
  }
  const expected = name.toLowerCase();
  for (const [key, value] of Object.entries(response.headers)) {
    if (key.toLowerCase() === expected) return String(value || "");
  }
  return "";
}

function parseContentRange(value) {
  const match = String(value || "").trim().match(/^bytes\s+(\d+)-(\d+)\/(\d+)$/i);
  if (!match) return null;
  return {
    start: Number(match[1]),
    end: Number(match[2]),
    total: Number(match[3])
  };
}

function resumableNextOffset(rangeHeader, fallback) {
  const match = String(rangeHeader || "").match(/bytes=0-(\d+)/i);
  return match ? Number(match[1]) + 1 : fallback;
}
