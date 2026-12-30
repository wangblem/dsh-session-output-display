window.__ModuleLoader__.load({
  id: 'dsh-session-output-display',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const {
      useCallback,
      useEffect,
      useMemo,
      useRef,
      useState,
      useSyncExternalStore,
    } = React;

    /* @pure:start */
    // localStorage 命名空间沿用旧的 session-output-display:*，保证更名后已有布局/筛选/已看记录不丢失；
    // 更早的 dsh-deliverables-dock:* 键仍作为回退读取。
    const STORAGE_KEY = 'session-output-display:collapsed-v1';
    const LEGACY_COLLAPSED_KEY = 'dsh-deliverables-dock:collapsed-v1';
    const POSITION_KEY = 'session-output-display:position-v1';
    const SIZE_KEY = 'session-output-display:size-v1';
    const LEGACY_POSITION_KEY = 'dsh-deliverables-dock:position-v1';
    const LEGACY_SIZE_KEY = 'dsh-deliverables-dock:size-v1';
    const STYLE_ID = 'dsh-session-output-display-style';
    const NOOP = () => {};
    const EDGE = 8;
    const MIN_W = 248;
    const MIN_H = 102;
    const MAX_W = 760;
    const MAX_H = 1200;

    // Copy of the tiny address builder from dsh-util-workspace-path. Client
    // plugins only require host-provided modules, so we keep this local.
    function sessionFileAddress(sessionId, path) {
      const encodeSegment = (segment) => encodeURIComponent(segment).replace(/%3A/gi, ':');
      const normalized = String(path).replace(/\\/g, '/').replace(/^(?:\.\/)+/, '');
      const encodedPath = normalized.split('/').map(encodeSegment).join('/');
      return `dsh-resource://file/session/${encodeSegment(sessionId)}/${encodedPath}`;
    }

    const FILE_TYPES = [
      ['pdf', 'PDF', 'pdf'],
      ['doc', 'W', 'word'], ['docx', 'W', 'word'], ['docm', 'W', 'word'], ['dotx', 'W', 'word'], ['odt', 'W', 'word'], ['rtf', 'W', 'word'],
      ['ppt', 'P', 'slides'], ['pptx', 'P', 'slides'], ['pptm', 'P', 'slides'], ['ppsx', 'P', 'slides'], ['odp', 'P', 'slides'],
      ['xls', 'X', 'sheet'], ['xlsx', 'X', 'sheet'], ['xlsm', 'X', 'sheet'], ['xlsb', 'X', 'sheet'], ['ods', 'X', 'sheet'], ['csv', 'CSV', 'sheet'], ['tsv', 'CSV', 'sheet'],
      ['m', 'M', 'matlab'], ['mlx', 'M', 'matlab'], ['mat', 'M', 'matlab'], ['slx', 'M', 'matlab'], ['fig', 'M', 'matlab'],
      ['png', 'IMG', 'image'], ['jpg', 'IMG', 'image'], ['jpeg', 'IMG', 'image'], ['gif', 'IMG', 'image'], ['webp', 'IMG', 'image'], ['svg', 'SVG', 'image'], ['bmp', 'IMG', 'image'],
      ['zip', 'ZIP', 'archive'], ['rar', 'ZIP', 'archive'], ['7z', 'ZIP', 'archive'], ['tar', 'ZIP', 'archive'], ['gz', 'ZIP', 'archive'],
      ['md', 'MD', 'text'], ['markdown', 'MD', 'text'], ['txt', 'TXT', 'text'], ['log', 'LOG', 'text'], ['json', 'JSON', 'code'], ['ipynb', 'NB', 'code'],
      ['js', '</>', 'code'], ['mjs', '</>', 'code'], ['cjs', '</>', 'code'], ['jsx', '</>', 'code'], ['ts', '</>', 'code'], ['tsx', '</>', 'code'],
      ['py', '</>', 'code'], ['java', '</>', 'code'], ['c', '</>', 'code'], ['h', '</>', 'code'], ['cpp', '</>', 'code'], ['cs', '</>', 'code'], ['go', '</>', 'code'], ['rs', '</>', 'code'],
      ['html', '</>', 'code'], ['htm', '</>', 'code'], ['css', '</>', 'code'], ['scss', '</>', 'code'], ['xml', '</>', 'code'], ['yaml', '</>', 'code'], ['yml', '</>', 'code'],
      ['sql', '</>', 'code'], ['sh', '</>', 'code'], ['ps1', '</>', 'code'], ['bat', '</>', 'code'], ['php', '</>', 'code'], ['rb', '</>', 'code'], ['lua', '</>', 'code'],
    ];
    const FILE_TYPE_MAP = new Map();
    for (const [ext, label, tone] of FILE_TYPES) {
      if (!FILE_TYPE_MAP.has(ext)) FILE_TYPE_MAP.set(ext, { label, tone });
    }

    // 产出类型（用于「设置」里按类型筛选显示）。每个扩展名只归一类；
    // 未列出的扩展名 / 无扩展名归入 other。筛选只影响列表显示，不改动
    // DSH 已追踪的交付物，也不影响左键打开、右键菜单。
    const FILTER_KEY = 'session-output-display:type-filter-v1';
    const DELIVERABLE_KINDS = [
      { id: 'word', label: 'Word 文档', hint: '.doc .docx .docm .dotx .odt .rtf', exts: ['doc', 'docx', 'docm', 'dotx', 'odt', 'rtf'] },
      { id: 'markdown', label: 'Markdown 文档', hint: '.md .markdown', exts: ['md', 'markdown'] },
      { id: 'python', label: 'Python 脚本', hint: '.py', exts: ['py'] },
      { id: 'pdf', label: 'PDF', hint: '.pdf', exts: ['pdf'] },
      { id: 'slides', label: '幻灯片', hint: '.ppt .pptx .pptm .ppsx .odp', exts: ['ppt', 'pptx', 'pptm', 'ppsx', 'odp'] },
      { id: 'sheet', label: '表格', hint: '.xls .xlsx .xlsm .xlsb .ods .csv .tsv', exts: ['xls', 'xlsx', 'xlsm', 'xlsb', 'ods', 'csv', 'tsv'] },
      { id: 'image', label: '图片', hint: '.png .jpg .jpeg .gif .webp .svg .bmp', exts: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'] },
      { id: 'matlab', label: 'MATLAB', hint: '.m .mlx .mat .slx .fig', exts: ['m', 'mlx', 'mat', 'slx', 'fig'] },
      { id: 'code', label: '其他代码', hint: '.js .ts .c .cpp .go .rs .html .css .sh .ps1 …', exts: ['js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'java', 'c', 'h', 'cpp', 'cs', 'go', 'rs', 'html', 'htm', 'css', 'scss', 'xml', 'yaml', 'yml', 'sql', 'sh', 'ps1', 'bat', 'php', 'rb', 'lua'] },
      { id: 'data', label: '数据 / Notebook', hint: '.json .ipynb', exts: ['json', 'ipynb'] },
      { id: 'text', label: '纯文本 / 日志', hint: '.txt .log', exts: ['txt', 'log'] },
      { id: 'archive', label: '压缩包', hint: '.zip .rar .7z .tar .gz', exts: ['zip', 'rar', '7z', 'tar', 'gz'] },
      { id: 'other', label: '其他', hint: '未归类的扩展名或无扩展名', exts: [] },
    ];
    const DELIVERABLE_KIND_MAP = new Map();
    for (const kind of DELIVERABLE_KINDS) {
      for (const ext of kind.exts) {
        if (!DELIVERABLE_KIND_MAP.has(ext)) DELIVERABLE_KIND_MAP.set(ext, kind.id);
      }
    }
    const DELIVERABLE_KIND_IDS = new Set(DELIVERABLE_KINDS.map((kind) => kind.id));

    function deliverableKind(name) {
      return DELIVERABLE_KIND_MAP.get(fileExtension(name)) || 'other';
    }

    function kindCountsOf(files) {
      const counts = {};
      for (const file of files) {
        const kind = deliverableKind(file.name);
        counts[kind] = (counts[kind] || 0) + 1;
      }
      return counts;
    }

    function visibleFilesOf(files, hiddenKinds) {
      return files.filter((file) => !hiddenKinds.has(deliverableKind(file.name)));
    }

    // 持久化的是「隐藏的类型 id」列表：默认空 = 全部显示；以后新增的类型也默认显示。
    function readHiddenKinds() {
      try {
        const value = JSON.parse(window.localStorage.getItem(FILTER_KEY) || '[]');
        return new Set(Array.isArray(value) ? value.filter((id) => typeof id === 'string' && DELIVERABLE_KIND_IDS.has(id)) : []);
      } catch {
        return new Set();
      }
    }

    function writeHiddenKinds(value) {
      try {
        const list = [...value].filter((id) => DELIVERABLE_KIND_IDS.has(id));
        if (list.length) window.localStorage.setItem(FILTER_KEY, JSON.stringify(list));
        else window.localStorage.removeItem(FILTER_KEY);
      } catch {
        // localStorage 不可用时筛选仅在本次挂载内生效。
      }
    }

    // 已查看记录 v2：{ [sessionId]: { marks: { [产出 key]: revision }, at: 毫秒时间戳 } }。
    // revision 取该文件最近一次出现的 Turn；同一路径重新产出也会变成未读。
    // 兼容 v1 的 { keys: [产出 key…], at }：旧记录只按路径判断，下一次展开时迁移为 v2。
    const SEEN_KEY = 'session-output-display:seen-v2';
    const LEGACY_SEEN_KEY = 'session-output-display:seen-v1';
    const SEEN_MAX_SESSIONS = 64;
    const SEEN_MAX_FILES = 200;

    function normalizeSeenEntry(entry) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
      const at = Number.isFinite(Number(entry.at)) ? Number(entry.at) : 0;
      if (entry.marks && typeof entry.marks === 'object' && !Array.isArray(entry.marks)) {
        const marks = {};
        for (const [key, revision] of Object.entries(entry.marks)) {
          if (typeof key === 'string' && (typeof revision === 'string' || typeof revision === 'number')) {
            marks[key] = String(revision);
          }
        }
        return { marks, at };
      }
      if (Array.isArray(entry.keys)) {
        const keys = [...new Set(entry.keys.filter((key) => typeof key === 'string'))];
        return { keys, at };
      }
      return null;
    }

    function readSeenMap() {
      try {
        const raw = window.localStorage.getItem(SEEN_KEY) ?? window.localStorage.getItem(LEGACY_SEEN_KEY);
        if (!raw) return {};
        const value = JSON.parse(raw);
        if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
        const entries = [];
        for (const [sessionId, entry] of Object.entries(value)) {
          const normalized = normalizeSeenEntry(entry);
          if (normalized) entries.push([sessionId, normalized]);
        }
        entries.sort((a, b) => b[1].at - a[1].at);
        const map = {};
        for (const [sessionId, entry] of entries.slice(0, SEEN_MAX_SESSIONS)) map[sessionId] = entry;
        return map;
      } catch {
        return {};
      }
    }

    function writeSeenMap(map) {
      try {
        window.localStorage.setItem(SEEN_KEY, JSON.stringify(map));
        window.localStorage.removeItem(LEGACY_SEEN_KEY);
      } catch {
        // 不可用时本次挂载内仍按内存状态显示红点/灰点。
      }
    }

    function isFileUnread(file, seenEntry) {
      if (!seenEntry || typeof seenEntry !== 'object') return true;
      if (seenEntry.marks && typeof seenEntry.marks === 'object' && !Array.isArray(seenEntry.marks)) {
        return seenEntry.marks[file.key] !== file.revision;
      }
      if (Array.isArray(seenEntry.keys)) return !seenEntry.keys.includes(file.key);
      return true;
    }

    function unreadCountOf(files, seenEntry) {
      let count = 0;
      for (const file of files) {
        if (isFileUnread(file, seenEntry)) count += 1;
      }
      return count;
    }

    // 展开时把当前会话全部产出的 revision 记为已看；内容未变则返回原对象，避免多余写入与重渲染。
    function markFilesSeen(seenMap, sessionKey, files, now) {
      if (!sessionKey) return seenMap;
      const marks = {};
      for (const file of files.slice(0, SEEN_MAX_FILES)) marks[file.key] = file.revision;
      const previous = seenMap[sessionKey];
      if (previous && previous.marks && typeof previous.marks === 'object') {
        const previousKeys = Object.keys(previous.marks);
        if (previousKeys.length === Object.keys(marks).length
          && previousKeys.every((key) => previous.marks[key] === marks[key])) {
          return seenMap;
        }
      }
      const next = { ...seenMap, [sessionKey]: { marks, at: now } };
      const ids = Object.keys(next);
      if (ids.length > SEEN_MAX_SESSIONS) {
        ids.sort((a, b) => (Number(next[a] && next[a].at) || 0) - (Number(next[b] && next[b].at) || 0));
        for (const id of ids.slice(0, ids.length - SEEN_MAX_SESSIONS)) delete next[id];
      }
      return next;
    }

    function fileName(path) {
      const parts = String(path).split(/[\\/]/);
      return parts[parts.length - 1] || String(path);
    }

    function fileExtension(name) {
      const dot = name.lastIndexOf('.');
      return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : '';
    }

    function fileType(name) {
      const ext = fileExtension(name);
      const known = FILE_TYPE_MAP.get(ext);
      if (known) return known;
      const label = ext ? ext.slice(0, 3).toUpperCase() : 'FILE';
      return { label, tone: 'neutral' };
    }

    function shortDirectory(path) {
      const parts = String(path).replace(/\\/g, '/').split('/');
      parts.pop();
      const nonEmpty = parts.filter(Boolean);
      if (nonEmpty.length === 0) return '';
      const tail = nonEmpty.slice(-2).join('/');
      return nonEmpty.length > 2 ? `…/${tail}` : tail;
    }

    // Same source the built-in deliverables card reads: every Turn's published
    // `deliverables` data. The newest Turn and newest item come first.
    // `key` deduplicates by path; `revision` records the latest Turn that emitted
    // the path so a later re-production can count as new without showing it twice.
    function collectDeliverables(timeline) {
      if (!timeline || !Array.isArray(timeline.turnOrder) || !timeline.turns) return [];
      const ordered = new Map();
      for (const turnNumber of timeline.turnOrder) {
        const turn = timeline.turns.get(turnNumber);
        const data = turn && turn.data ? turn.data.get('deliverables') : undefined;
        if (!data) continue;
        const items = [...(Array.isArray(data.produced) ? data.produced : []), ...(Array.isArray(data.presented) ? data.presented : [])];
        for (const item of items) {
          if (!item || typeof item.path !== 'string' || item.path.trim().length === 0) continue;
          const path = item.path;
          const key = path.toLowerCase();
          const revision = String(turnNumber);
          ordered.delete(key);
          ordered.set(key, { key, revision, path, name: fileName(path), directory: shortDirectory(path) });
        }
      }
      return [...ordered.values()].reverse();
    }

    function readCollapsed() {
      try {
        const value = window.localStorage.getItem(STORAGE_KEY);
        if (value !== null) return value === '1';
        const legacy = window.localStorage.getItem(LEGACY_COLLAPSED_KEY);
        if (legacy !== null) return legacy === '1';
        // 默认收起为胶囊：有未查看的新产出时由红色角标提示，展开查看后转灰。
        return true;
      } catch {
        return true;
      }
    }

    function writeCollapsed(value) {
      try {
        window.localStorage.setItem(STORAGE_KEY, value ? '1' : '0');
      } catch {
        // Private mode or a storage policy may reject persistence. The toggle
        // still works for this mounted component.
      }
    }

    function readPosition() {
      try {
        const value = JSON.parse(
          window.localStorage.getItem(POSITION_KEY) ?? window.localStorage.getItem(LEGACY_POSITION_KEY),
        );
        return value && Number.isFinite(value.x) && Number.isFinite(value.y) ? { x: value.x, y: value.y } : null;
      } catch {
        return null;
      }
    }

    function writePosition(value) {
      try {
        if (value) window.localStorage.setItem(POSITION_KEY, JSON.stringify(value));
        else window.localStorage.removeItem(POSITION_KEY);
      } catch {
        // Dragging still works when storage is unavailable.
      }
    }

    function readSize() {
      try {
        const value = JSON.parse(
          window.localStorage.getItem(SIZE_KEY) ?? window.localStorage.getItem(LEGACY_SIZE_KEY),
        );
        return value && Number.isFinite(value.w) && Number.isFinite(value.h) ? { w: value.w, h: value.h } : null;
      } catch {
        return null;
      }
    }

    function writeSize(value) {
      try {
        if (value) window.localStorage.setItem(SIZE_KEY, JSON.stringify(value));
        else window.localStorage.removeItem(SIZE_KEY);
      } catch {
        // Resizing still works when storage is unavailable.
      }
    }
    /* @pure:end */

    function markSvg(d, size, extra) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        ...extra,
      }, h('path', { d }));
    }

    const ICON_FILES = 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z M14 2v6h6 M8 13h8 M8 17h6';
    const ICON_CHEVRON_UP = 'm6 15 6-6 6 6';
    const ICON_CHEVRON_DOWN = 'm6 9 6 6 6-6';
    const ICON_OPEN = 'M7 17 17 7 M9 7h8v8';

    function FileMark({ type }) {
      return h('span', {
        className: `ddock-ftype ddock-tone-${type.tone}`,
        'aria-hidden': 'true',
        style: { fontSize: type.label.length > 2 ? '8.5px' : '11px' },
      }, type.label);
    }

    function DeliverablesDock(props) {
      const { sessionSource, panelInfo, openDeliverable, useContextMenu } = props;
      const subscribeSession = useCallback((notify) => sessionSource.subscribe(notify), [sessionSource]);
      const getSession = useCallback(() => sessionSource.getSnapshot(), [sessionSource]);
      const binding = useSyncExternalStore(subscribeSession, getSession);
      const subscribePanel = useCallback((notify) => (panelInfo ? panelInfo.subscribe(notify) : NOOP), [panelInfo]);
      const getPanel = useCallback(() => (panelInfo ? panelInfo.getSnapshot() : null), [panelInfo]);
      const panel = useSyncExternalStore(subscribePanel, getPanel);
      const chatSource = binding && binding.hooks ? binding.hooks.chat : undefined;
      const subscribeChat = useCallback((notify) => (chatSource ? chatSource.subscribe(notify) : NOOP), [chatSource]);
      const getChat = useCallback(() => (chatSource ? chatSource.getSnapshot() : null), [chatSource]);
      const chat = useSyncExternalStore(subscribeChat, getChat);
      const [collapsed, setCollapsed] = useState(readCollapsed);
      const [position, setPosition] = useState(readPosition);
      const [size, setSize] = useState(readSize);
      const [hiddenKinds, setHiddenKinds] = useState(readHiddenKinds);
      const [settingsOpen, setSettingsOpen] = useState(false);
      const [seenMap, setSeenMap] = useState(readSeenMap);
      const layerRef = useRef(null);
      const dragRef = useRef(null);
      const resizeRef = useRef(null);
      const suppressClickUntilRef = useRef(0);
      const timeline = chat ? chat.timeline : undefined;
      const files = useMemo(() => collectDeliverables(timeline), [timeline]);
      const visibleFiles = useMemo(() => visibleFilesOf(files, hiddenKinds), [files, hiddenKinds]);
      const kindCounts = useMemo(() => kindCountsOf(files), [files]);
      const sessionKey = binding && typeof binding.key === 'string' ? binding.key : null;
      const seenEntry = sessionKey ? seenMap[sessionKey] : null;
      const unreadCount = useMemo(
        () => unreadCountOf(visibleFiles, seenEntry),
        [visibleFiles, seenEntry],
      );

      useEffect(() => {
        if (!position && !size) return undefined;
        const fit = () => {
          const layer = layerRef.current;
          if (!layer) return;
          const rect = layer.getBoundingClientRect();
          let nextSize = size;
          if (size) {
            const maxW = Math.min(MAX_W, Math.max(160, window.innerWidth - EDGE * 2));
            const maxH = Math.min(MAX_H, Math.max(96, window.innerHeight - EDGE * 2));
            const w = Math.max(160, Math.min(size.w, maxW));
            const h = Math.max(96, Math.min(size.h, maxH));
            if (w !== size.w || h !== size.h) {
              nextSize = { w: Math.round(w), h: Math.round(h) };
              setSize(nextSize);
              writeSize(nextSize);
            }
          }
          if (position) {
            const width = !collapsed && nextSize ? nextSize.w : rect.width;
            const height = !collapsed && nextSize ? nextSize.h : rect.height;
            const x = Math.max(EDGE, Math.min(position.x, window.innerWidth - width - EDGE));
            const y = Math.max(EDGE, Math.min(position.y, window.innerHeight - height - EDGE));
            if (x !== position.x || y !== position.y) {
              const next = { x: Math.round(x), y: Math.round(y) };
              setPosition(next);
              writePosition(next);
            }
          }
        };
        fit();
        window.addEventListener('resize', fit);
        return () => window.removeEventListener('resize', fit);
      }, [position, size, collapsed, files.length]);

      useEffect(() => () => {
        if (dragRef.current) dragRef.current.stop();
        if (resizeRef.current) resizeRef.current.stop();
      }, []);

      // 其他标签页/窗口修改了布局、筛选或已看记录时同步过来。
      useEffect(() => {
        const onStorage = (event) => {
          if (event.storageArea && event.storageArea !== window.localStorage) return;
          const key = event.key;
          if (key === null || key === STORAGE_KEY || key === LEGACY_COLLAPSED_KEY) setCollapsed(readCollapsed());
          if (key === null || key === FILTER_KEY) setHiddenKinds(readHiddenKinds());
          if (key === null || key === SEEN_KEY || key === LEGACY_SEEN_KEY) setSeenMap(readSeenMap());
          if (key === null || key === POSITION_KEY || key === LEGACY_POSITION_KEY
            || key === SIZE_KEY || key === LEGACY_SIZE_KEY) {
            setPosition(readPosition());
            setSize(readSize());
          }
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
      }, []);

      // 切换会话时退出设置视图，避免把上一个会话的筛选上下文带过去。
      useEffect(() => {
        setSettingsOpen(false);
      }, [binding && binding.key]);

      // 展开即视为已查看：把该会话当前全部产出的 revision 记为已看（角标转灰）。
      // 收起时新到的路径，或同一路径在新 Turn 重新产出 → revision 不在记录里 → 角标重新变红。
      useEffect(() => {
        if (collapsed || !sessionKey || files.length === 0) return;
        const next = markFilesSeen(seenMap, sessionKey, files, Date.now());
        if (next === seenMap) return;
        writeSeenMap(next);
        setSeenMap(next);
      }, [collapsed, sessionKey, files, seenMap]);

      const chatVisible = Boolean(panel && panel.activePanelId === null);
      const sessionFace = binding && binding.hooks ? binding.hooks.session : undefined;
      const boundSessionId = binding && binding.key;
      useEffect(() => {
        if (!chatVisible || !sessionFace || typeof sessionFace.loadOlder !== 'function' || typeof sessionFace.getSnapshot !== 'function') return undefined;
        let cancelled = false;
        const waitForChange = () => new Promise((resolve) => {
          let settled = false;
          let timer;
          let unsubscribe;
          const finish = () => {
            if (settled) return;
            settled = true;
            if (timer !== undefined) clearTimeout(timer);
            if (unsubscribe) unsubscribe();
            resolve();
          };
          unsubscribe = sessionFace.subscribe(finish);
          if (settled) unsubscribe();
          else timer = setTimeout(finish, 250);
        });
        const loadAll = async () => {
          while (!cancelled) {
            const before = sessionFace.getSnapshot();
            if (!before || before.openState === 'error' || !before.hasMore) return;
            if (before.openState !== 'open' || before.loadingOlder || before.historyLoadStatus === 'pendingConsumption') {
              await waitForChange();
              continue;
            }
            if (before.historyLoadStatus === 'error') return;
            await sessionFace.loadOlder();
            if (cancelled) return;
            const after = sessionFace.getSnapshot();
            if (!after || after.historyLoadStatus === 'error') return;
            if (after.hasMore && after.openState === 'open' && after.historyLoadStatus === 'idle' && !after.loadingOlder && after === before) {
              await waitForChange();
            }
          }
        };
        void loadAll();
        return () => { cancelled = true; };
      }, [chatVisible, sessionFace, boundSessionId]);

      if (!sessionSource || !binding || !chatSource || typeof binding.key !== 'string' || files.length === 0) return null;
      if (!panel || panel.activePanelId !== null) return null;

      const sessionId = binding.key;
      const getTriggerProps = useContextMenu ? useContextMenu().getTriggerProps : () => ({});
      const updateCollapsed = (value) => {
        setCollapsed(value);
        writeCollapsed(value);
      };
      const resetLayout = () => {
        writePosition(null);
        writeSize(null);
        setPosition(null);
        setSize(null);
      };
      const startDrag = (event) => {
        if (dragRef.current || resizeRef.current || (event.pointerType === 'mouse' && event.button !== 0)) return;
        const layer = layerRef.current;
        if (!layer) return;
        const rect = layer.getBoundingClientRect();
        const drag = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          offsetX: event.clientX - rect.left,
          offsetY: event.clientY - rect.top,
          x: rect.left,
          y: rect.top,
          moved: false,
        };
        const stop = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', end);
          window.removeEventListener('pointercancel', end);
          if (dragRef.current === drag) dragRef.current = null;
        };
        const move = (moveEvent) => {
          if (moveEvent.pointerId !== drag.pointerId) return;
          if (!drag.moved && Math.hypot(moveEvent.clientX - drag.startX, moveEvent.clientY - drag.startY) < 4) return;
          drag.moved = true;
          moveEvent.preventDefault();
          const bounds = layer.getBoundingClientRect();
          const maxX = Math.max(EDGE, window.innerWidth - bounds.width - EDGE);
          const maxY = Math.max(EDGE, window.innerHeight - bounds.height - EDGE);
          drag.x = Math.round(Math.max(EDGE, Math.min(maxX, moveEvent.clientX - drag.offsetX)));
          drag.y = Math.round(Math.max(EDGE, Math.min(maxY, moveEvent.clientY - drag.offsetY)));
          setPosition({ x: drag.x, y: drag.y });
        };
        const end = (endEvent) => {
          if (endEvent.pointerId !== drag.pointerId) return;
          stop();
          if (!drag.moved) return;
          suppressClickUntilRef.current = Date.now() + 250;
          writePosition({ x: drag.x, y: drag.y });
        };
        drag.stop = stop;
        dragRef.current = drag;
        window.addEventListener('pointermove', move, { passive: false });
        window.addEventListener('pointerup', end);
        window.addEventListener('pointercancel', end);
      };
      const startResize = (side, event) => {
        if (dragRef.current || resizeRef.current || (event.pointerType === 'mouse' && event.button !== 0)) return;
        event.preventDefault();
        event.stopPropagation();
        const layer = layerRef.current;
        if (!layer) return;
        const rect = layer.getBoundingClientRect();
        const resize = {
          pointerId: event.pointerId,
          side,
          startX: event.clientX,
          startY: event.clientY,
          left: Math.round(rect.left),
          top: Math.round(rect.top),
          right: Math.round(rect.right),
          bottom: Math.round(rect.bottom),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          moved: false,
        };
        const west = side === 'w' || side === 'nw' || side === 'sw';
        const east = side === 'e' || side === 'ne' || side === 'se';
        const north = side === 'n' || side === 'nw' || side === 'ne';
        const south = side === 's' || side === 'sw' || side === 'se';
        const stop = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', end);
          window.removeEventListener('pointercancel', end);
          if (resizeRef.current === resize) resizeRef.current = null;
        };
        const move = (moveEvent) => {
          if (moveEvent.pointerId !== resize.pointerId) return;
          const dx = moveEvent.clientX - resize.startX;
          const dy = moveEvent.clientY - resize.startY;
          if (!resize.moved && Math.hypot(dx, dy) < 3) return;
          resize.moved = true;
          moveEvent.preventDefault();
          const maxW = Math.min(MAX_W, Math.max(160, window.innerWidth - EDGE * 2));
          const maxH = Math.min(MAX_H, Math.max(96, window.innerHeight - EDGE * 2));
          let x = resize.left;
          let y = resize.top;
          let w = resize.width;
          let h = resize.height;
          if (west) {
            const available = Math.max(1, Math.min(maxW, resize.right - EDGE));
            w = Math.round(Math.max(Math.min(MIN_W, available), Math.min(available, resize.width - dx)));
            x = resize.right - w;
          } else if (east) {
            const available = Math.max(1, Math.min(maxW, window.innerWidth - EDGE - resize.left));
            w = Math.round(Math.max(Math.min(MIN_W, available), Math.min(available, resize.width + dx)));
          }
          if (north) {
            const available = Math.max(1, Math.min(maxH, resize.bottom - EDGE));
            h = Math.round(Math.max(Math.min(MIN_H, available), Math.min(available, resize.height - dy)));
            y = resize.bottom - h;
          } else if (south) {
            const available = Math.max(1, Math.min(maxH, window.innerHeight - EDGE - resize.top));
            h = Math.round(Math.max(Math.min(MIN_H, available), Math.min(available, resize.height + dy)));
          }
          resize.currentX = x;
          resize.currentY = y;
          resize.currentW = w;
          resize.currentH = h;
          setPosition({ x, y });
          setSize({ w, h });
        };
        const end = (endEvent) => {
          if (endEvent.pointerId !== resize.pointerId) return;
          stop();
          if (!resize.moved) return;
          const nextPosition = { x: resize.currentX, y: resize.currentY };
          const nextSize = { w: resize.currentW, h: resize.currentH };
          writePosition(nextPosition);
          writeSize(nextSize);
        };
        resize.stop = stop;
        resizeRef.current = resize;
        window.addEventListener('pointermove', move, { passive: false });
        window.addEventListener('pointerup', end);
        window.addEventListener('pointercancel', end);
      };
      const layerProps = {
        ref: layerRef,
        className: `ddock-layer${position ? ' ddock-fixed' : ''}`,
        style: position ? { left: `${position.x}px`, top: `${position.y}px` } : undefined,
      };
      const setKindVisible = (kindId, visible) => {
        const next = new Set(hiddenKinds);
        if (visible) next.delete(kindId);
        else next.add(kindId);
        writeHiddenKinds(next);
        setHiddenKinds(next);
      };
      const showAllKinds = () => {
        const next = new Set();
        writeHiddenKinds(next);
        setHiddenKinds(next);
      };

      if (collapsed) {
        const unread = unreadCount > 0;
        const titleParts = [];
        if (unread) titleParts.push(`有 ${unreadCount} 个新产出未查看`);
        if (hiddenKinds.size > 0) titleParts.push(`已隐藏 ${hiddenKinds.size} 类`);
        titleParts.push('拖动移动', '点击展开会话产出');
        return h('div', { ...layerProps, 'data-session-output-display': 'collapsed' },
          h('button', {
            type: 'button',
            className: 'ddock-pill',
            onPointerDown: startDrag,
            onClick: () => {
              if (Date.now() >= suppressClickUntilRef.current) updateCollapsed(false);
            },
            title: titleParts.join(' · '),
            'aria-expanded': false,
            'aria-label': `会话产出，显示 ${visibleFiles.length} 个${unread ? `，${unreadCount} 个新产出未查看` : ''}${hiddenKinds.size > 0 ? `，已隐藏 ${hiddenKinds.size} 类` : ''}，点击展开`,
            'data-ddock-unread': unreadCount,
          },
            h('span', { className: 'ddock-mark' }, markSvg(ICON_FILES, 15)),
            h('span', null, '会话产出'),
            h('span', {
              className: `ddock-count${unread ? ' ddock-count-new' : ''}`,
              title: unread ? `${unreadCount} 个新产出未查看` : '没有新产出',
            }, visibleFiles.length),
            markSvg(ICON_CHEVRON_UP, 14),
          ),
        );
      }

      const rows = visibleFiles.map((file) => {
        const type = fileType(file.name);
        const menuProps = getTriggerProps({ kind: 'file', value: { sessionId, path: file.path } });
        return h('button', {
          key: file.key,
          type: 'button',
          className: 'ddock-row',
          onClick: () => openDeliverable(sessionId, file.path),
          title: file.path,
          'aria-label': `打开 ${file.name}`,
          ...menuProps,
        },
          h(FileMark, { type }),
          h('span', { className: 'ddock-meta' },
            h('span', { className: 'ddock-name' }, file.name),
            file.directory ? h('span', { className: 'ddock-dir' }, file.directory) : null,
          ),
          h('span', { className: 'ddock-open' }, markSvg(ICON_OPEN, 13)),
        );
      });

      const cardStyle = size ? { width: `${size.w}px`, height: `${size.h}px` } : undefined;
      const resizeHandle = (side) => h('span', {
        className: `ddock-resize ddock-resize-${side}`,
        'aria-hidden': 'true',
        onPointerDown: (event) => startResize(side, event),
      });
      const resizeHandles = ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se'].map(resizeHandle);

      const settingsBody = h('div', {
        className: 'ddock-list ddock-settings',
        role: 'group',
        'aria-label': '选择显示哪些类型的成果',
        'data-ddock-settings-panel': '1',
      },
        h('p', { className: 'ddock-settings-note' }, '勾选要显示的成果类型（只影响这里的列表显示，不删除会话已追踪的产出）。'),
        ...DELIVERABLE_KINDS.map((kind) => {
          const count = kindCounts[kind.id] || 0;
          const shown = !hiddenKinds.has(kind.id);
          return h('label', {
            key: kind.id,
            className: `ddock-kind${shown ? '' : ' ddock-kind-off'}`,
            title: kind.hint,
            'data-ddock-kind': kind.id,
          },
            h('input', {
              type: 'checkbox',
              className: 'ddock-kind-check',
              checked: shown,
              'data-ddock-kind-check': kind.id,
              onChange: (event) => setKindVisible(kind.id, event.target.checked),
            }),
            h('span', { className: 'ddock-kind-text' },
              h('span', { className: 'ddock-kind-label' }, kind.label),
              h('span', { className: 'ddock-kind-hint' }, kind.hint),
            ),
            h('span', {
              className: `ddock-kind-count${count === 0 ? ' ddock-kind-zero' : ''}`,
              title: `本次会话 ${count} 个`,
            }, `${count} 个`),
          );
        }),
        hiddenKinds.size > 0 ? h('div', { className: 'ddock-settings-foot' },
          h('span', null, `已隐藏 ${hiddenKinds.size} 类`),
          h('button', { type: 'button', className: 'ddock-link-btn', onClick: showAllKinds }, '全部显示'),
        ) : null,
      );

      const listBody = rows.length > 0
        ? h('div', { className: 'ddock-list', role: 'list', 'aria-label': '本次会话生成或展示的文件' }, rows)
        : h('div', { className: 'ddock-list' },
          h('div', { className: 'ddock-empty' },
            h('span', null, '已按类型隐藏全部产出'),
            h('button', { type: 'button', className: 'ddock-link-btn', onClick: () => setSettingsOpen(true) }, '调整显示类型'),
          ),
        );

      return h('div', { ...layerProps, 'data-session-output-display': 'expanded' },
        h('section', {
          className: `ddock-card${size ? ' ddock-sized' : ''}`,
          style: cardStyle,
          role: 'region',
          'aria-label': '会话产出',
          onKeyDown: (event) => {
            if (event.key === 'Escape' && settingsOpen) {
              event.stopPropagation();
              setSettingsOpen(false);
            }
          },
        },
          h('header', {
            className: 'ddock-head',
            title: '按住拖动移动 · 双击恢复默认',
            onPointerDown: (event) => {
              if (event.target && event.target.closest && event.target.closest('button')) return;
              startDrag(event);
            },
            onDoubleClick: (event) => {
              if (event.target && event.target.closest && event.target.closest('button')) return;
              resetLayout();
            },
          },
            h('span', { className: 'ddock-mark' }, markSvg(ICON_FILES, 15)),
            h('span', { className: 'ddock-title' }, settingsOpen ? '设置' : '会话产出'),
            settingsOpen ? null : h('span', {
              className: 'ddock-count',
              title: hiddenKinds.size ? `显示 ${visibleFiles.length} 个（共 ${files.length} 个）` : `共 ${files.length} 个文件`,
            }, visibleFiles.length),
            h('button', {
              type: 'button',
              className: 'ddock-settings-btn',
              onClick: () => setSettingsOpen((open) => !open),
              'aria-pressed': settingsOpen,
              title: settingsOpen ? '返回会话产出列表' : '选择显示哪些类型的成果',
              'data-ddock-settings': 'toggle',
            }, settingsOpen ? '返回' : '设置'),
            h('span', { className: 'ddock-spacer' }),
            h('button', {
              type: 'button',
              className: 'ddock-icon-btn',
              onClick: () => updateCollapsed(true),
              title: '收起到右下角',
              'aria-label': '收起会话产出',
              'aria-expanded': true,
            }, markSvg(ICON_CHEVRON_DOWN, 16)),
          ),
          settingsOpen ? settingsBody : listBody,
          ...resizeHandles,
        ),
      );
    }

    const CSS = `
.ddock-layer{position:fixed;right:16px;bottom:calc(166px + env(safe-area-inset-bottom,0px));z-index:9000;display:flex;justify-content:flex-end;align-items:flex-end;max-width:calc(100vw - 24px);pointer-events:none;color:var(--dsw-alias-label-primary,#1f2328);font-family:var(--dsw-font-family,inherit);line-height:1.4;text-align:left}
.ddock-layer.ddock-fixed{right:auto;bottom:auto}
.ddock-layer *,.ddock-layer *::before,.ddock-layer *::after{box-sizing:border-box}
.ddock-card{pointer-events:auto;position:relative;width:296px;max-width:calc(100vw - 24px);display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-layer-1,#fff);border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.24));border-radius:14px;box-shadow:0 12px 34px color-mix(in srgb,var(--dsw-alias-label-primary,#000) 12%,transparent),0 2px 8px color-mix(in srgb,var(--dsw-alias-label-primary,#000) 5%,transparent);transform-origin:100% 100%;animation:ddock-appear .16s ease-out both}
.ddock-head{display:flex;align-items:center;flex:0 0 auto;gap:7px;min-height:42px;padding:8px 8px 8px 11px;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.18));background:transparent;cursor:grab;user-select:none;touch-action:none}
.ddock-head:active{cursor:grabbing}
.ddock-mark{display:inline-flex;align-items:center;justify-content:center;flex:none;width:23px;height:23px;border-radius:7px;color:var(--dsw-alias-label-primary,#0f1115);background:color-mix(in srgb,var(--dsw-alias-label-primary,#0f1115) 6.5%,transparent)}
.ddock-title{font-size:13px;font-weight:400;letter-spacing:.01em;white-space:nowrap;color:var(--dsw-alias-label-primary,#1f2328)}
.ddock-settings-btn{appearance:none;flex:none;display:inline-flex;align-items:center;height:22px;padding:0 6px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary,#1f2328);font-family:inherit;font-size:13px;font-weight:400;letter-spacing:.01em;line-height:1;white-space:nowrap;cursor:pointer;transition:background .12s ease,color .12s ease}
.ddock-settings-btn:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary,#1f2328) 8%,transparent)}
.ddock-settings-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#3b6ef5);outline-offset:-2px}
.ddock-count{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:18px;height:18px;padding:0 5px;border-radius:999px;font-size:11px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary,#667085);background:color-mix(in srgb,var(--dsw-alias-label-primary,#1f2328) 9%,transparent);transition:background .18s ease,color .18s ease}
.ddock-count-new{color:#fff;background:#fa5151}
.ddock-spacer{flex:1 1 auto;min-width:0}
.ddock-icon-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:26px;height:26px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-tertiary,#81858c);cursor:pointer;transition:background .12s ease,color .12s ease}
.ddock-icon-btn:hover{color:var(--dsw-alias-label-primary,#1f2328);background:color-mix(in srgb,var(--dsw-alias-label-primary,#1f2328) 8%,transparent)}
.ddock-icon-btn:focus-visible,.ddock-row:focus-visible,.ddock-pill:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#3b6ef5);outline-offset:-2px}
.ddock-list{display:flex;flex-direction:column;gap:1px;min-height:0;max-height:clamp(122px,calc(100vh - 424px),276px);overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;padding:5px 5px 9px;margin-right:6px}
.ddock-card.ddock-sized .ddock-list{flex:1 1 auto;min-height:0;max-height:none}
.ddock-list::-webkit-scrollbar{width:12px}
.ddock-list::-webkit-scrollbar-track{background:color-mix(in srgb,var(--dsw-alias-label-primary,#000) 6.5%,transparent);border-radius:999px;margin:2px 2px}
.ddock-list::-webkit-scrollbar-thumb{border-radius:999px;min-height:32px;background:color-mix(in srgb,var(--dsw-alias-label-primary,#000) 32%,transparent);border:2px solid transparent;background-clip:padding-box}
.ddock-list::-webkit-scrollbar-thumb:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary,#000) 44%,transparent);border:2px solid transparent;background-clip:padding-box}
.ddock-list::-webkit-scrollbar-button:single-button{display:block;height:13px;background-color:transparent;background-position:center;background-repeat:no-repeat;background-size:8px 8px}
.ddock-list::-webkit-scrollbar-button:single-button:vertical:decrement{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M1.5 6.5 5 3l3.5 3.5' fill='none' stroke='%2381858c' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")}
.ddock-list::-webkit-scrollbar-button:single-button:vertical:increment{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M1.5 3.5 5 7l3.5-3.5' fill='none' stroke='%2381858c' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")}
.ddock-row{display:flex;align-items:center;gap:9px;flex:none;width:100%;min-height:45px;padding:6px 7px;border:0;border-radius:9px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background .12s ease}
.ddock-row:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary,#1f2328) 5.5%,transparent)}
.ddock-row:active{background:color-mix(in srgb,var(--dsw-alias-label-primary,#1f2328) 10%,transparent)}
.ddock-ftype{display:inline-flex;align-items:center;justify-content:center;flex:none;width:32px;height:32px;border-radius:8px;font-weight:700;line-height:1;letter-spacing:.01em;white-space:nowrap;font-family:var(--dsw-font-family,inherit)}
.ddock-tone-word{color:var(--dsw-alias-state-business-primary,#2f6bff);background:color-mix(in srgb,var(--dsw-alias-state-business-primary,#2f6bff) 11%,transparent)}
.ddock-tone-pdf{color:var(--dsw-alias-state-error-primary,#d93f3f);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#d93f3f) 12%,transparent)}
.ddock-tone-slides{color:var(--dsw-alias-state-warn-label,#b45309);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#f59e0b) 13%,transparent)}
.ddock-tone-sheet,.ddock-tone-image{color:var(--dsw-alias-state-success-primary,#248a4a);background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#248a4a) 12%,transparent)}
.ddock-tone-matlab{color:var(--dsw-alias-state-business-primary,#2f6bff);background:color-mix(in srgb,var(--dsw-alias-state-business-primary,#2f6bff) 11%,transparent)}
.ddock-tone-code{color:var(--dsw-alias-label-primary,#0f1115);background:color-mix(in srgb,var(--dsw-alias-label-primary,#0f1115) 6.5%,transparent)}
.ddock-tone-text,.ddock-tone-archive,.ddock-tone-neutral{color:var(--dsw-alias-label-primary,#0f1115);background:color-mix(in srgb,var(--dsw-alias-label-primary,#0f1115) 6.5%,transparent)}
.ddock-meta{display:flex;flex-direction:column;gap:1px;flex:1 1 auto;min-width:0}
.ddock-name{display:block;font-size:13px;font-weight:500;line-height:1.38;color:var(--dsw-alias-label-primary,#1f2328);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ddock-dir{display:block;font-size:11px;line-height:1.35;color:var(--dsw-alias-label-secondary,#667085);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ddock-open{display:inline-flex;align-items:center;justify-content:center;flex:none;width:18px;height:18px;color:var(--dsw-alias-label-secondary,#667085);opacity:.55;transition:opacity .12s ease,transform .12s ease}
.ddock-row:hover .ddock-open{opacity:.95;transform:translate(1px,-1px)}
.ddock-settings{gap:0;padding:4px 5px 9px}
.ddock-settings-note{flex:none;margin:4px 7px 6px;font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary,#667085)}
.ddock-kind{display:flex;align-items:center;gap:9px;flex:none;min-height:40px;padding:4px 7px;border-radius:9px;cursor:pointer;user-select:none}
.ddock-kind:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary,#1f2328) 5.5%,transparent)}
.ddock-kind-check{flex:none;width:15px;height:15px;margin:0;accent-color:var(--dsw-alias-brand-primary,#3b6ef5);cursor:pointer}
.ddock-kind-text{display:flex;flex-direction:column;gap:1px;flex:1 1 auto;min-width:0}
.ddock-kind-label{font-size:13px;font-weight:500;line-height:1.35;color:var(--dsw-alias-label-primary,#1f2328);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ddock-kind-hint{font-size:11px;line-height:1.35;color:var(--dsw-alias-label-secondary,#667085);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ddock-kind-off .ddock-kind-label,.ddock-kind-off .ddock-kind-hint{opacity:.55}
.ddock-kind-count{flex:none;font-size:11px;color:var(--dsw-alias-label-secondary,#667085);font-variant-numeric:tabular-nums}
.ddock-kind-zero{opacity:.5}
.ddock-settings-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none;padding:6px 8px 2px;font-size:11px;color:var(--dsw-alias-label-secondary,#667085)}
.ddock-empty{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px;flex:1 1 auto;min-height:64px;padding:12px 8px;font-size:12px;color:var(--dsw-alias-label-secondary,#667085);text-align:center}
.ddock-link-btn{appearance:none;border:0;background:transparent;padding:0;font:inherit;font-size:12px;color:var(--dsw-alias-brand-primary,#3b6ef5);cursor:pointer;text-decoration:underline;text-underline-offset:2px;white-space:nowrap}
.ddock-link-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#3b6ef5);outline-offset:2px;border-radius:3px}
.ddock-pill{pointer-events:auto;display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 11px 0 8px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.24));border-radius:999px;background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1f2328);box-shadow:0 6px 20px color-mix(in srgb,var(--dsw-alias-label-primary,#000) 11%,transparent);font:inherit;font-size:12px;font-weight:400;line-height:1;cursor:grab;user-select:none;touch-action:none;white-space:nowrap;transition:transform .12s ease,border-color .12s ease}
.ddock-pill .ddock-mark{width:22px;height:22px;border-radius:999px}
.ddock-pill:hover{transform:translateY(-1px);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#3b6ef5) 40%,var(--dsw-alias-border-l2,rgba(127,127,127,.24)))}
.ddock-pill:active{transform:translateY(0);cursor:grabbing}
.ddock-resize{position:absolute;z-index:2;background:transparent;touch-action:none}
.ddock-resize-n,.ddock-resize-s{left:12px;right:18px;height:5px;cursor:ns-resize}
.ddock-resize-n{top:0}
.ddock-resize-s{bottom:0}
.ddock-resize-w{width:5px;cursor:ew-resize}
.ddock-resize-e{width:6px;cursor:ew-resize}
.ddock-resize-w{left:0;top:12px;bottom:12px}
.ddock-resize-e{right:0;top:10px;bottom:13px}
.ddock-resize-nw,.ddock-resize-ne,.ddock-resize-sw,.ddock-resize-se{width:10px;height:10px}
.ddock-resize-nw{left:0;top:0;width:12px;cursor:nwse-resize}
.ddock-resize-ne{right:0;top:0;width:8px;height:8px;cursor:nesw-resize}
.ddock-resize-sw{left:0;bottom:0;width:12px;height:12px;cursor:nesw-resize}
.ddock-resize-se{right:0;bottom:0;width:10px;height:12px;cursor:nwse-resize}
@keyframes ddock-appear{from{opacity:0;transform:translateY(6px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
@media (prefers-reduced-motion:reduce){.ddock-card{animation:none}.ddock-icon-btn,.ddock-row,.ddock-open,.ddock-pill{transition:none}}
@media (max-width:520px){.ddock-layer{right:12px;bottom:calc(156px + env(safe-area-inset-bottom,0px));max-width:calc(100vw - 24px)}.ddock-card{width:280px}}
`;

    return {
      inject: ['slots', 'uiSession', 'sidebarRight', 'layout'],
      apply(ctx) {
        ctx.effect(() => {
          const old = document.getElementById(STYLE_ID);
          if (old) old.remove();
          const style = document.createElement('style');
          style.id = STYLE_ID;
          style.textContent = CSS;
          document.head.appendChild(style);
          return () => style.remove();
        }, 'deliverables-dock: styles');

        const sessionSource = ctx.uiSession.adapter.current;
        const openDeliverable = (sessionId, path) => {
          if (typeof sessionId !== 'string' || typeof path !== 'string' || path.length === 0) return;
          ctx.sidebarRight.openResourceIn(sessionId, sessionFileAddress(sessionId, path), { destination: 'sidebar' });
        };

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'deliverables-dock',
          order: 60,
          inject: () => ({ sessionSource, panelInfo: ctx.layout.panelInfo, openDeliverable }),
        }, DeliverablesDock));
      },
    };
  },
});
