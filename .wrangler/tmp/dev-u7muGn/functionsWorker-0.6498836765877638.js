var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// .wrangler/tmp/pages-0OihCf/functionsWorker-0.6498836765877638.mjs
import { Writable } from "node:stream";
import { EventEmitter } from "node:events";
var __defProp2 = Object.defineProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
// @__NO_SIDE_EFFECTS__
function createNotImplementedError(name) {
  return new Error(`[unenv] ${name} is not implemented yet!`);
}
__name(createNotImplementedError, "createNotImplementedError");
__name2(createNotImplementedError, "createNotImplementedError");
// @__NO_SIDE_EFFECTS__
function notImplemented(name) {
  const fn = /* @__PURE__ */ __name2(() => {
    throw /* @__PURE__ */ createNotImplementedError(name);
  }, "fn");
  return Object.assign(fn, { __unenv__: true });
}
__name(notImplemented, "notImplemented");
__name2(notImplemented, "notImplemented");
// @__NO_SIDE_EFFECTS__
function notImplementedClass(name) {
  return class {
    __unenv__ = true;
    constructor() {
      throw new Error(`[unenv] ${name} is not implemented yet!`);
    }
  };
}
__name(notImplementedClass, "notImplementedClass");
__name2(notImplementedClass, "notImplementedClass");
var _timeOrigin = globalThis.performance?.timeOrigin ?? Date.now();
var _performanceNow = globalThis.performance?.now ? globalThis.performance.now.bind(globalThis.performance) : () => Date.now() - _timeOrigin;
var nodeTiming = {
  name: "node",
  entryType: "node",
  startTime: 0,
  duration: 0,
  nodeStart: 0,
  v8Start: 0,
  bootstrapComplete: 0,
  environment: 0,
  loopStart: 0,
  loopExit: 0,
  idleTime: 0,
  uvMetricsInfo: {
    loopCount: 0,
    events: 0,
    eventsWaiting: 0
  },
  detail: void 0,
  toJSON() {
    return this;
  }
};
var PerformanceEntry = class {
  static {
    __name(this, "PerformanceEntry");
  }
  static {
    __name2(this, "PerformanceEntry");
  }
  __unenv__ = true;
  detail;
  entryType = "event";
  name;
  startTime;
  constructor(name, options) {
    this.name = name;
    this.startTime = options?.startTime || _performanceNow();
    this.detail = options?.detail;
  }
  get duration() {
    return _performanceNow() - this.startTime;
  }
  toJSON() {
    return {
      name: this.name,
      entryType: this.entryType,
      startTime: this.startTime,
      duration: this.duration,
      detail: this.detail
    };
  }
};
var PerformanceMark = class PerformanceMark2 extends PerformanceEntry {
  static {
    __name(this, "PerformanceMark2");
  }
  static {
    __name2(this, "PerformanceMark");
  }
  entryType = "mark";
  constructor() {
    super(...arguments);
  }
  get duration() {
    return 0;
  }
};
var PerformanceMeasure = class extends PerformanceEntry {
  static {
    __name(this, "PerformanceMeasure");
  }
  static {
    __name2(this, "PerformanceMeasure");
  }
  entryType = "measure";
};
var PerformanceResourceTiming = class extends PerformanceEntry {
  static {
    __name(this, "PerformanceResourceTiming");
  }
  static {
    __name2(this, "PerformanceResourceTiming");
  }
  entryType = "resource";
  serverTiming = [];
  connectEnd = 0;
  connectStart = 0;
  decodedBodySize = 0;
  domainLookupEnd = 0;
  domainLookupStart = 0;
  encodedBodySize = 0;
  fetchStart = 0;
  initiatorType = "";
  name = "";
  nextHopProtocol = "";
  redirectEnd = 0;
  redirectStart = 0;
  requestStart = 0;
  responseEnd = 0;
  responseStart = 0;
  secureConnectionStart = 0;
  startTime = 0;
  transferSize = 0;
  workerStart = 0;
  responseStatus = 0;
};
var PerformanceObserverEntryList = class {
  static {
    __name(this, "PerformanceObserverEntryList");
  }
  static {
    __name2(this, "PerformanceObserverEntryList");
  }
  __unenv__ = true;
  getEntries() {
    return [];
  }
  getEntriesByName(_name, _type) {
    return [];
  }
  getEntriesByType(type) {
    return [];
  }
};
var Performance = class {
  static {
    __name(this, "Performance");
  }
  static {
    __name2(this, "Performance");
  }
  __unenv__ = true;
  timeOrigin = _timeOrigin;
  eventCounts = /* @__PURE__ */ new Map();
  _entries = [];
  _resourceTimingBufferSize = 0;
  navigation = void 0;
  timing = void 0;
  timerify(_fn, _options) {
    throw /* @__PURE__ */ createNotImplementedError("Performance.timerify");
  }
  get nodeTiming() {
    return nodeTiming;
  }
  eventLoopUtilization() {
    return {};
  }
  markResourceTiming() {
    return new PerformanceResourceTiming("");
  }
  onresourcetimingbufferfull = null;
  now() {
    if (this.timeOrigin === _timeOrigin) {
      return _performanceNow();
    }
    return Date.now() - this.timeOrigin;
  }
  clearMarks(markName) {
    this._entries = markName ? this._entries.filter((e) => e.name !== markName) : this._entries.filter((e) => e.entryType !== "mark");
  }
  clearMeasures(measureName) {
    this._entries = measureName ? this._entries.filter((e) => e.name !== measureName) : this._entries.filter((e) => e.entryType !== "measure");
  }
  clearResourceTimings() {
    this._entries = this._entries.filter((e) => e.entryType !== "resource" || e.entryType !== "navigation");
  }
  getEntries() {
    return this._entries;
  }
  getEntriesByName(name, type) {
    return this._entries.filter((e) => e.name === name && (!type || e.entryType === type));
  }
  getEntriesByType(type) {
    return this._entries.filter((e) => e.entryType === type);
  }
  mark(name, options) {
    const entry = new PerformanceMark(name, options);
    this._entries.push(entry);
    return entry;
  }
  measure(measureName, startOrMeasureOptions, endMark) {
    let start;
    let end;
    if (typeof startOrMeasureOptions === "string") {
      start = this.getEntriesByName(startOrMeasureOptions, "mark")[0]?.startTime;
      end = this.getEntriesByName(endMark, "mark")[0]?.startTime;
    } else {
      start = Number.parseFloat(startOrMeasureOptions?.start) || this.now();
      end = Number.parseFloat(startOrMeasureOptions?.end) || this.now();
    }
    const entry = new PerformanceMeasure(measureName, {
      startTime: start,
      detail: {
        start,
        end
      }
    });
    this._entries.push(entry);
    return entry;
  }
  setResourceTimingBufferSize(maxSize) {
    this._resourceTimingBufferSize = maxSize;
  }
  addEventListener(type, listener, options) {
    throw /* @__PURE__ */ createNotImplementedError("Performance.addEventListener");
  }
  removeEventListener(type, listener, options) {
    throw /* @__PURE__ */ createNotImplementedError("Performance.removeEventListener");
  }
  dispatchEvent(event) {
    throw /* @__PURE__ */ createNotImplementedError("Performance.dispatchEvent");
  }
  toJSON() {
    return this;
  }
};
var PerformanceObserver = class {
  static {
    __name(this, "PerformanceObserver");
  }
  static {
    __name2(this, "PerformanceObserver");
  }
  __unenv__ = true;
  static supportedEntryTypes = [];
  _callback = null;
  constructor(callback) {
    this._callback = callback;
  }
  takeRecords() {
    return [];
  }
  disconnect() {
    throw /* @__PURE__ */ createNotImplementedError("PerformanceObserver.disconnect");
  }
  observe(options) {
    throw /* @__PURE__ */ createNotImplementedError("PerformanceObserver.observe");
  }
  bind(fn) {
    return fn;
  }
  runInAsyncScope(fn, thisArg, ...args) {
    return fn.call(thisArg, ...args);
  }
  asyncId() {
    return 0;
  }
  triggerAsyncId() {
    return 0;
  }
  emitDestroy() {
    return this;
  }
};
var performance = globalThis.performance && "addEventListener" in globalThis.performance ? globalThis.performance : new Performance();
if (!("__unenv__" in performance)) {
  const proto = Performance.prototype;
  for (const key of Object.getOwnPropertyNames(proto)) {
    if (key !== "constructor" && !(key in performance)) {
      const desc = Object.getOwnPropertyDescriptor(proto, key);
      if (desc) {
        Object.defineProperty(performance, key, desc);
      }
    }
  }
}
globalThis.performance = performance;
globalThis.Performance = Performance;
globalThis.PerformanceEntry = PerformanceEntry;
globalThis.PerformanceMark = PerformanceMark;
globalThis.PerformanceMeasure = PerformanceMeasure;
globalThis.PerformanceObserver = PerformanceObserver;
globalThis.PerformanceObserverEntryList = PerformanceObserverEntryList;
globalThis.PerformanceResourceTiming = PerformanceResourceTiming;
var noop_default = Object.assign(() => {
}, { __unenv__: true });
var _console = globalThis.console;
var _ignoreErrors = true;
var _stderr = new Writable();
var _stdout = new Writable();
var log = _console?.log ?? noop_default;
var info = _console?.info ?? log;
var trace = _console?.trace ?? info;
var debug = _console?.debug ?? log;
var table = _console?.table ?? log;
var error = _console?.error ?? log;
var warn = _console?.warn ?? error;
var createTask = _console?.createTask ?? /* @__PURE__ */ notImplemented("console.createTask");
var clear = _console?.clear ?? noop_default;
var count = _console?.count ?? noop_default;
var countReset = _console?.countReset ?? noop_default;
var dir = _console?.dir ?? noop_default;
var dirxml = _console?.dirxml ?? noop_default;
var group = _console?.group ?? noop_default;
var groupEnd = _console?.groupEnd ?? noop_default;
var groupCollapsed = _console?.groupCollapsed ?? noop_default;
var profile = _console?.profile ?? noop_default;
var profileEnd = _console?.profileEnd ?? noop_default;
var time = _console?.time ?? noop_default;
var timeEnd = _console?.timeEnd ?? noop_default;
var timeLog = _console?.timeLog ?? noop_default;
var timeStamp = _console?.timeStamp ?? noop_default;
var Console = _console?.Console ?? /* @__PURE__ */ notImplementedClass("console.Console");
var _times = /* @__PURE__ */ new Map();
var _stdoutErrorHandler = noop_default;
var _stderrErrorHandler = noop_default;
var workerdConsole = globalThis["console"];
var {
  assert,
  clear: clear2,
  // @ts-expect-error undocumented public API
  context,
  count: count2,
  countReset: countReset2,
  // @ts-expect-error undocumented public API
  createTask: createTask2,
  debug: debug2,
  dir: dir2,
  dirxml: dirxml2,
  error: error2,
  group: group2,
  groupCollapsed: groupCollapsed2,
  groupEnd: groupEnd2,
  info: info2,
  log: log2,
  profile: profile2,
  profileEnd: profileEnd2,
  table: table2,
  time: time2,
  timeEnd: timeEnd2,
  timeLog: timeLog2,
  timeStamp: timeStamp2,
  trace: trace2,
  warn: warn2
} = workerdConsole;
Object.assign(workerdConsole, {
  Console,
  _ignoreErrors,
  _stderr,
  _stderrErrorHandler,
  _stdout,
  _stdoutErrorHandler,
  _times
});
var console_default = workerdConsole;
globalThis.console = console_default;
var hrtime = /* @__PURE__ */ Object.assign(/* @__PURE__ */ __name2(/* @__PURE__ */ __name(function hrtime2(startTime) {
  const now2 = Date.now();
  const seconds = Math.trunc(now2 / 1e3);
  const nanos = now2 % 1e3 * 1e6;
  if (startTime) {
    let diffSeconds = seconds - startTime[0];
    let diffNanos = nanos - startTime[0];
    if (diffNanos < 0) {
      diffSeconds = diffSeconds - 1;
      diffNanos = 1e9 + diffNanos;
    }
    return [diffSeconds, diffNanos];
  }
  return [seconds, nanos];
}, "hrtime2"), "hrtime"), { bigint: /* @__PURE__ */ __name2(/* @__PURE__ */ __name(function bigint() {
  return BigInt(Date.now() * 1e6);
}, "bigint"), "bigint") });
var ReadStream = class {
  static {
    __name(this, "ReadStream");
  }
  static {
    __name2(this, "ReadStream");
  }
  fd;
  isRaw = false;
  isTTY = false;
  constructor(fd) {
    this.fd = fd;
  }
  setRawMode(mode) {
    this.isRaw = mode;
    return this;
  }
};
var WriteStream = class {
  static {
    __name(this, "WriteStream");
  }
  static {
    __name2(this, "WriteStream");
  }
  fd;
  columns = 80;
  rows = 24;
  isTTY = false;
  constructor(fd) {
    this.fd = fd;
  }
  clearLine(dir3, callback) {
    callback && callback();
    return false;
  }
  clearScreenDown(callback) {
    callback && callback();
    return false;
  }
  cursorTo(x, y, callback) {
    callback && typeof callback === "function" && callback();
    return false;
  }
  moveCursor(dx, dy, callback) {
    callback && callback();
    return false;
  }
  getColorDepth(env2) {
    return 1;
  }
  hasColors(count3, env2) {
    return false;
  }
  getWindowSize() {
    return [this.columns, this.rows];
  }
  write(str, encoding, cb) {
    if (str instanceof Uint8Array) {
      str = new TextDecoder().decode(str);
    }
    try {
      console.log(str);
    } catch {
    }
    cb && typeof cb === "function" && cb();
    return false;
  }
};
var NODE_VERSION = "22.14.0";
var Process = class _Process extends EventEmitter {
  static {
    __name(this, "_Process");
  }
  static {
    __name2(this, "Process");
  }
  env;
  hrtime;
  nextTick;
  constructor(impl) {
    super();
    this.env = impl.env;
    this.hrtime = impl.hrtime;
    this.nextTick = impl.nextTick;
    for (const prop of [...Object.getOwnPropertyNames(_Process.prototype), ...Object.getOwnPropertyNames(EventEmitter.prototype)]) {
      const value = this[prop];
      if (typeof value === "function") {
        this[prop] = value.bind(this);
      }
    }
  }
  // --- event emitter ---
  emitWarning(warning, type, code) {
    console.warn(`${code ? `[${code}] ` : ""}${type ? `${type}: ` : ""}${warning}`);
  }
  emit(...args) {
    return super.emit(...args);
  }
  listeners(eventName) {
    return super.listeners(eventName);
  }
  // --- stdio (lazy initializers) ---
  #stdin;
  #stdout;
  #stderr;
  get stdin() {
    return this.#stdin ??= new ReadStream(0);
  }
  get stdout() {
    return this.#stdout ??= new WriteStream(1);
  }
  get stderr() {
    return this.#stderr ??= new WriteStream(2);
  }
  // --- cwd ---
  #cwd = "/";
  chdir(cwd2) {
    this.#cwd = cwd2;
  }
  cwd() {
    return this.#cwd;
  }
  // --- dummy props and getters ---
  arch = "";
  platform = "";
  argv = [];
  argv0 = "";
  execArgv = [];
  execPath = "";
  title = "";
  pid = 200;
  ppid = 100;
  get version() {
    return `v${NODE_VERSION}`;
  }
  get versions() {
    return { node: NODE_VERSION };
  }
  get allowedNodeEnvironmentFlags() {
    return /* @__PURE__ */ new Set();
  }
  get sourceMapsEnabled() {
    return false;
  }
  get debugPort() {
    return 0;
  }
  get throwDeprecation() {
    return false;
  }
  get traceDeprecation() {
    return false;
  }
  get features() {
    return {};
  }
  get release() {
    return {};
  }
  get connected() {
    return false;
  }
  get config() {
    return {};
  }
  get moduleLoadList() {
    return [];
  }
  constrainedMemory() {
    return 0;
  }
  availableMemory() {
    return 0;
  }
  uptime() {
    return 0;
  }
  resourceUsage() {
    return {};
  }
  // --- noop methods ---
  ref() {
  }
  unref() {
  }
  // --- unimplemented methods ---
  umask() {
    throw /* @__PURE__ */ createNotImplementedError("process.umask");
  }
  getBuiltinModule() {
    return void 0;
  }
  getActiveResourcesInfo() {
    throw /* @__PURE__ */ createNotImplementedError("process.getActiveResourcesInfo");
  }
  exit() {
    throw /* @__PURE__ */ createNotImplementedError("process.exit");
  }
  reallyExit() {
    throw /* @__PURE__ */ createNotImplementedError("process.reallyExit");
  }
  kill() {
    throw /* @__PURE__ */ createNotImplementedError("process.kill");
  }
  abort() {
    throw /* @__PURE__ */ createNotImplementedError("process.abort");
  }
  dlopen() {
    throw /* @__PURE__ */ createNotImplementedError("process.dlopen");
  }
  setSourceMapsEnabled() {
    throw /* @__PURE__ */ createNotImplementedError("process.setSourceMapsEnabled");
  }
  loadEnvFile() {
    throw /* @__PURE__ */ createNotImplementedError("process.loadEnvFile");
  }
  disconnect() {
    throw /* @__PURE__ */ createNotImplementedError("process.disconnect");
  }
  cpuUsage() {
    throw /* @__PURE__ */ createNotImplementedError("process.cpuUsage");
  }
  setUncaughtExceptionCaptureCallback() {
    throw /* @__PURE__ */ createNotImplementedError("process.setUncaughtExceptionCaptureCallback");
  }
  hasUncaughtExceptionCaptureCallback() {
    throw /* @__PURE__ */ createNotImplementedError("process.hasUncaughtExceptionCaptureCallback");
  }
  initgroups() {
    throw /* @__PURE__ */ createNotImplementedError("process.initgroups");
  }
  openStdin() {
    throw /* @__PURE__ */ createNotImplementedError("process.openStdin");
  }
  assert() {
    throw /* @__PURE__ */ createNotImplementedError("process.assert");
  }
  binding() {
    throw /* @__PURE__ */ createNotImplementedError("process.binding");
  }
  // --- attached interfaces ---
  permission = { has: /* @__PURE__ */ notImplemented("process.permission.has") };
  report = {
    directory: "",
    filename: "",
    signal: "SIGUSR2",
    compact: false,
    reportOnFatalError: false,
    reportOnSignal: false,
    reportOnUncaughtException: false,
    getReport: /* @__PURE__ */ notImplemented("process.report.getReport"),
    writeReport: /* @__PURE__ */ notImplemented("process.report.writeReport")
  };
  finalization = {
    register: /* @__PURE__ */ notImplemented("process.finalization.register"),
    unregister: /* @__PURE__ */ notImplemented("process.finalization.unregister"),
    registerBeforeExit: /* @__PURE__ */ notImplemented("process.finalization.registerBeforeExit")
  };
  memoryUsage = Object.assign(() => ({
    arrayBuffers: 0,
    rss: 0,
    external: 0,
    heapTotal: 0,
    heapUsed: 0
  }), { rss: /* @__PURE__ */ __name2(() => 0, "rss") });
  // --- undefined props ---
  mainModule = void 0;
  domain = void 0;
  // optional
  send = void 0;
  exitCode = void 0;
  channel = void 0;
  getegid = void 0;
  geteuid = void 0;
  getgid = void 0;
  getgroups = void 0;
  getuid = void 0;
  setegid = void 0;
  seteuid = void 0;
  setgid = void 0;
  setgroups = void 0;
  setuid = void 0;
  // internals
  _events = void 0;
  _eventsCount = void 0;
  _exiting = void 0;
  _maxListeners = void 0;
  _debugEnd = void 0;
  _debugProcess = void 0;
  _fatalException = void 0;
  _getActiveHandles = void 0;
  _getActiveRequests = void 0;
  _kill = void 0;
  _preload_modules = void 0;
  _rawDebug = void 0;
  _startProfilerIdleNotifier = void 0;
  _stopProfilerIdleNotifier = void 0;
  _tickCallback = void 0;
  _disconnect = void 0;
  _handleQueue = void 0;
  _pendingMessage = void 0;
  _channel = void 0;
  _send = void 0;
  _linkedBinding = void 0;
};
var globalProcess = globalThis["process"];
var getBuiltinModule = globalProcess.getBuiltinModule;
var workerdProcess = getBuiltinModule("node:process");
var unenvProcess = new Process({
  env: globalProcess.env,
  hrtime,
  // `nextTick` is available from workerd process v1
  nextTick: workerdProcess.nextTick
});
var { exit, features, platform } = workerdProcess;
var {
  _channel,
  _debugEnd,
  _debugProcess,
  _disconnect,
  _events,
  _eventsCount,
  _exiting,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _handleQueue,
  _kill,
  _linkedBinding,
  _maxListeners,
  _pendingMessage,
  _preload_modules,
  _rawDebug,
  _send,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  arch,
  argv,
  argv0,
  assert: assert2,
  availableMemory,
  binding,
  channel,
  chdir,
  config,
  connected,
  constrainedMemory,
  cpuUsage,
  cwd,
  debugPort,
  disconnect,
  dlopen,
  domain,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exitCode,
  finalization,
  getActiveResourcesInfo,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getMaxListeners,
  getuid,
  hasUncaughtExceptionCaptureCallback,
  hrtime: hrtime3,
  initgroups,
  kill,
  listenerCount,
  listeners,
  loadEnvFile,
  mainModule,
  memoryUsage,
  moduleLoadList,
  nextTick,
  off,
  on,
  once,
  openStdin,
  permission,
  pid,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  reallyExit,
  ref,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  send,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setMaxListeners,
  setSourceMapsEnabled,
  setuid,
  setUncaughtExceptionCaptureCallback,
  sourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  throwDeprecation,
  title,
  traceDeprecation,
  umask,
  unref,
  uptime,
  version,
  versions
} = unenvProcess;
var _process = {
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  hasUncaughtExceptionCaptureCallback,
  setUncaughtExceptionCaptureCallback,
  loadEnvFile,
  sourceMapsEnabled,
  arch,
  argv,
  argv0,
  chdir,
  config,
  connected,
  constrainedMemory,
  availableMemory,
  cpuUsage,
  cwd,
  debugPort,
  dlopen,
  disconnect,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exit,
  finalization,
  features,
  getBuiltinModule,
  getActiveResourcesInfo,
  getMaxListeners,
  hrtime: hrtime3,
  kill,
  listeners,
  listenerCount,
  memoryUsage,
  nextTick,
  on,
  off,
  once,
  pid,
  platform,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  setMaxListeners,
  setSourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  title,
  throwDeprecation,
  traceDeprecation,
  umask,
  uptime,
  version,
  versions,
  // @ts-expect-error old API
  domain,
  initgroups,
  moduleLoadList,
  reallyExit,
  openStdin,
  assert: assert2,
  binding,
  send,
  exitCode,
  channel,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getuid,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setuid,
  permission,
  mainModule,
  _events,
  _eventsCount,
  _exiting,
  _maxListeners,
  _debugEnd,
  _debugProcess,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _kill,
  _preload_modules,
  _rawDebug,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  _disconnect,
  _handleQueue,
  _pendingMessage,
  _channel,
  _send,
  _linkedBinding
};
var process_default = _process;
globalThis.process = process_default;
var TIPOS = { hatch: "hatchback", sedan: "sed\xE1n", suv: "SUV", pickup: "camioneta", van: "furg\xF3n", minivan: "minivan", coupe: "deportivo" };
var CATALOGO = {
  "Toyota": { "Yaris": "sedan", "Yaris Sport": "hatch", "Yaris Cross": "suv", "Corolla": "sedan", "Corolla Cross": "suv", "Etios": "sedan", "Agya": "hatch", "Raize": "suv", "Rush": "suv", "RAV4": "suv", "Fortuner": "suv", "4Runner": "suv", "Land Cruiser Prado": "suv", "Land Cruiser": "suv", "Hilux": "pickup", "Tundra": "pickup", "Prius": "hatch", "C-HR": "suv", "Hiace": "van", "86": "coupe", "GR86": "coupe", "Supra": "coupe", "Camry": "sedan", "Tercel": "sedan", "Starlet": "hatch" },
  "Chevrolet": { "Spark": "hatch", "Sail": "sedan", "Onix": "sedan", "Prisma": "sedan", "Cruze": "sedan", "Aveo": "sedan", "Sonic": "hatch", "Groove": "suv", "Tracker": "suv", "Captiva": "suv", "Equinox": "suv", "Blazer": "suv", "Traverse": "suv", "Tahoe": "suv", "Trailblazer": "suv", "Spin": "minivan", "Montana": "pickup", "Colorado": "pickup", "D-Max": "pickup", "Silverado": "pickup", "N300": "van", "N400": "van", "Camaro": "coupe" },
  "Hyundai": { "Grand i10": "hatch", "i10": "hatch", "i20": "hatch", "Accent": "sedan", "Elantra": "sedan", "Veloster": "coupe", "Venue": "suv", "Creta": "suv", "Kona": "suv", "Tucson": "suv", "Santa Fe": "suv", "Palisade": "suv", "Staria": "van", "H-1": "van", "Porter": "pickup" },
  "Kia": { "Morning": "hatch", "Picanto": "hatch", "Rio": "hatch", "Rio 5": "hatch", "Soluto": "sedan", "Cerato": "sedan", "Sonet": "suv", "Seltos": "suv", "Sportage": "suv", "Sorento": "suv", "Carnival": "minivan", "Niro": "suv", "Frontier": "pickup" },
  "Nissan": { "March": "hatch", "Versa": "sedan", "V-Drive": "sedan", "Sentra": "sedan", "Tiida": "hatch", "Kicks": "suv", "Qashqai": "suv", "X-Trail": "suv", "Murano": "suv", "Pathfinder": "suv", "Navara": "pickup", "NP300": "pickup", "Frontier": "pickup", "Terrano": "pickup", "NV350": "van", "Urvan": "van" },
  "Mazda": { "Mazda2": "hatch", "Mazda3": "sedan", "Mazda6": "sedan", "CX-3": "suv", "CX-30": "suv", "CX-5": "suv", "CX-50": "suv", "CX-60": "suv", "CX-9": "suv", "CX-90": "suv", "BT-50": "pickup", "MX-5": "coupe" },
  "Suzuki": { "Alto": "hatch", "Celerio": "hatch", "S-Presso": "hatch", "Swift": "hatch", "Baleno": "hatch", "Dzire": "sedan", "Ciaz": "sedan", "Ignis": "suv", "Vitara": "suv", "Grand Vitara": "suv", "Grand Nomade": "suv", "S-Cross": "suv", "Jimny": "suv", "Ertiga": "minivan", "XL7": "suv", "Fronx": "suv", "APV": "van" },
  "Ford": { "Fiesta": "hatch", "Focus": "hatch", "Ka": "hatch", "Fusion": "sedan", "EcoSport": "suv", "Escape": "suv", "Territory": "suv", "Kuga": "suv", "Edge": "suv", "Explorer": "suv", "Expedition": "suv", "Bronco": "suv", "Ranger": "pickup", "Maverick": "pickup", "F-150": "pickup", "Transit": "van", "Mustang": "coupe" },
  "Volkswagen": { "Gol": "hatch", "Up": "hatch", "Polo": "hatch", "Virtus": "sedan", "Voyage": "sedan", "Jetta": "sedan", "Golf": "hatch", "Vento": "sedan", "T-Cross": "suv", "Nivus": "suv", "Taos": "suv", "Tiguan": "suv", "Touareg": "suv", "Saveiro": "pickup", "Amarok": "pickup", "Crafter": "van", "Transporter": "van" },
  "Peugeot": { "208": "hatch", "2008": "suv", "301": "sedan", "308": "hatch", "3008": "suv", "408": "sedan", "5008": "suv", "Partner": "van", "Rifter": "minivan", "Expert": "van", "Boxer": "van", "Landtrek": "pickup" },
  "Citro\xEBn": { "C3": "hatch", "C3 Aircross": "suv", "C4": "hatch", "C4 Cactus": "suv", "C5 Aircross": "suv", "C-Elys\xE9e": "sedan", "Berlingo": "van", "Jumpy": "van", "Jumper": "van" },
  "Renault": { "Kwid": "hatch", "Clio": "hatch", "Sandero": "hatch", "Logan": "sedan", "Symbol": "sedan", "Stepway": "hatch", "Duster": "suv", "Captur": "suv", "Arkana": "suv", "Koleos": "suv", "Oroch": "pickup", "Alaskan": "pickup", "Kangoo": "van", "Express": "van", "Master": "van" },
  "Honda": { "Fit": "hatch", "City": "sedan", "Civic": "sedan", "Accord": "sedan", "WR-V": "suv", "HR-V": "suv", "ZR-V": "suv", "CR-V": "suv", "Pilot": "suv" },
  "Mitsubishi": { "Mirage": "hatch", "ASX": "suv", "Eclipse Cross": "suv", "Outlander": "suv", "Montero": "suv", "Montero Sport": "suv", "L200": "pickup", "Katana": "pickup" },
  "Subaru": { "Impreza": "hatch", "XV": "suv", "Crosstrek": "suv", "Forester": "suv", "Outback": "suv", "Evoltis": "suv", "WRX": "sedan" },
  "Jeep": { "Renegade": "suv", "Compass": "suv", "Commander": "suv", "Cherokee": "suv", "Grand Cherokee": "suv", "Wrangler": "suv", "Gladiator": "pickup" },
  "RAM": { "700": "pickup", "1000": "pickup", "1500": "pickup", "2500": "pickup", "Rampage": "pickup" },
  "Dodge": { "Journey": "suv", "Durango": "suv", "Challenger": "coupe", "Ram": "pickup" },
  "Fiat": { "Mobi": "hatch", "Argo": "hatch", "Cronos": "sedan", "Pulse": "suv", "Fastback": "suv", "Strada": "pickup", "Toro": "pickup", "Fiorino": "van", "Ducato": "van" },
  "Chery": { "QQ": "hatch", "Arrizo 5": "sedan", "Tiggo": "suv", "Tiggo 2": "suv", "Tiggo 2 Pro": "suv", "Tiggo 3": "suv", "Tiggo 4": "suv", "Tiggo 4 Pro": "suv", "Tiggo 7": "suv", "Tiggo 7 Pro": "suv", "Tiggo 8": "suv", "Tiggo 8 Pro": "suv" },
  "MG": { "MG3": "hatch", "MG5": "sedan", "MG GT": "sedan", "ZS": "suv", "ZX": "suv", "HS": "suv", "RX5": "suv", "MG4": "hatch" },
  "Great Wall": { "Wingle": "pickup", "Wingle 5": "pickup", "Wingle 7": "pickup", "Poer": "pickup", "Voleex C30": "sedan", "M4": "suv", "H6": "suv" },
  "Haval": { "Jolion": "suv", "H6": "suv", "Dargo": "suv", "H2": "suv" },
  "Changan": { "Alsvin": "sedan", "CS15": "suv", "CS35": "suv", "CS35 Plus": "suv", "CS55": "suv", "CS55 Plus": "suv", "CX70": "suv", "UNI-T": "suv", "UNI-K": "suv", "Hunter": "pickup", "MD201": "van" },
  "JAC": { "S2": "suv", "S3": "suv", "JS2": "suv", "JS3": "suv", "JS4": "suv", "JS6": "suv", "JS8": "suv", "T6": "pickup", "T8": "pickup", "T9": "pickup", "Sunray": "van", "Refine": "van" },
  "Geely": { "GX3": "suv", "Coolray": "suv", "Azkarra": "suv", "Okavango": "suv", "Emgrand": "sedan" },
  "Jetour": { "X70": "suv", "X70 Plus": "suv", "Dashing": "suv", "T2": "suv" },
  "Omoda": { "C5": "suv", "E5": "suv" },
  "Jaecoo": { "7": "suv" },
  "BYD": { "Dolphin": "hatch", "Dolphin Mini": "hatch", "Seal": "sedan", "Yuan Plus": "suv", "Song Plus": "suv", "Tang": "suv", "Shark": "pickup" },
  "DFSK": { "Glory 500": "suv", "Glory 580": "suv", "600": "suv", "C31": "pickup", "C35": "van" },
  "Maxus": { "T60": "pickup", "T90": "pickup", "D60": "suv", "G10": "van", "V80": "van", "Deliver 9": "van" },
  "SsangYong": { "Tivoli": "suv", "Korando": "suv", "Rexton": "suv", "Actyon": "pickup", "Stavic": "minivan", "Musso": "pickup", "Grand Musso": "pickup" },
  "Kaiyi": { "X3": "suv", "X3 Pro": "suv", "E5": "sedan" },
  "BAIC": { "X25": "suv", "X35": "suv", "X55": "suv", "BJ40": "suv" },
  "Foton": { "Tunland": "pickup", "View": "van", "Midi": "van" },
  "Skoda": { "Fabia": "hatch", "Rapid": "sedan", "Octavia": "sedan", "Kamiq": "suv", "Karoq": "suv", "Kodiaq": "suv" },
  "BMW": { "Serie 1": "hatch", "Serie 2": "coupe", "Serie 3": "sedan", "Serie 5": "sedan", "X1": "suv", "X2": "suv", "X3": "suv", "X4": "suv", "X5": "suv", "X6": "suv" },
  "Mercedes-Benz": { "Clase A": "hatch", "Clase C": "sedan", "Clase E": "sedan", "GLA": "suv", "GLB": "suv", "GLC": "suv", "GLE": "suv", "Sprinter": "van", "Vito": "van" },
  "Audi": { "A1": "hatch", "A3": "sedan", "A4": "sedan", "Q2": "suv", "Q3": "suv", "Q5": "suv", "Q7": "suv" },
  "Volvo": { "XC40": "suv", "XC60": "suv", "XC90": "suv", "S60": "sedan" },
  "Land Rover": { "Evoque": "suv", "Range Rover Evoque": "suv", "Discovery Sport": "suv", "Defender": "suv", "Range Rover Sport": "suv" },
  "Mini": { "Cooper": "hatch", "Countryman": "suv", "John Cooper Works": "hatch" },
  "Porsche": { "Macan": "suv", "Cayenne": "suv", "911": "coupe" },
  "Lexus": { "UX": "suv", "NX": "suv", "RX": "suv" },
  "Opel": { "Corsa": "hatch", "Astra": "hatch", "Mokka": "suv", "Crossland": "suv", "Grandland": "suv", "Combo": "van" },
  "DS": { "DS 3": "suv", "DS 7": "suv" },
  "Jaguar": { "F-Pace": "suv", "E-Pace": "suv", "XE": "sedan" }
};
var ALIAS_MARCA = {
  "chevy": "Chevrolet",
  "vw": "Volkswagen",
  "volkswagen": "Volkswagen",
  "mercedes": "Mercedes-Benz",
  "mercedesbenz": "Mercedes-Benz",
  "benz": "Mercedes-Benz",
  "citroen": "Citro\xEBn",
  "greatwall": "Great Wall",
  "gwm": "Great Wall",
  "landrover": "Land Rover",
  "rangerover": "Land Rover",
  "ssang": "SsangYong",
  "ssangyong": "SsangYong",
  "kgm": "SsangYong",
  "dongfeng": "DFSK",
  "mazda": "Mazda"
};
var norm = /* @__PURE__ */ __name2((s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, ""), "norm");
function lev(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
__name(lev, "lev");
__name2(lev, "lev");
function mejor(q, opciones) {
  const n = norm(q);
  if (!n) return null;
  let best = null;
  for (const o of opciones) {
    const m = norm(o);
    let s;
    if (m === n) s = 0;
    else if (m.startsWith(n) && n.length >= 2) s = 0.3 + (m.length - n.length) * 0.02;
    else if (n.startsWith(m) && m.length >= 2) s = 0.4 + (n.length - m.length) * 0.05;
    else {
      const d = lev(n, m), tol = n.length <= 4 ? 1 : n.length <= 7 ? 2 : 3;
      if (d > tol) continue;
      s = 1 + d;
    }
    if (!best || s < best.s) best = { o, s };
  }
  return best;
}
__name(mejor, "mejor");
__name2(mejor, "mejor");
var marcas = /* @__PURE__ */ __name2(() => Object.keys(CATALOGO), "marcas");
var modelosDe = /* @__PURE__ */ __name2((marca) => Object.keys(CATALOGO[marca] || {}), "modelosDe");
function reconocer(marcaTxt, modeloTxt) {
  const nm = norm(marcaTxt);
  let marca = ALIAS_MARCA[nm] || null, corregido = false;
  if (!marca) {
    const b2 = mejor(marcaTxt, marcas());
    if (b2) {
      marca = b2.o;
      corregido = b2.s > 0;
    }
  }
  if (!marca) return { marca: null, modelo: null, tipo: null, estado: "desconocido" };
  if (norm(marca) !== nm && !ALIAS_MARCA[nm]) corregido = true;
  const b = mejor(modeloTxt, modelosDe(marca));
  if (!b) return { marca, modelo: null, tipo: null, estado: "marca", marcaCorregida: corregido };
  return { marca, modelo: b.o, tipo: CATALOGO[marca][b.o], estado: corregido || b.s > 0 ? "corregido" : "exacto" };
}
__name(reconocer, "reconocer");
__name2(reconocer, "reconocer");
var ISS = "https://token.actions.githubusercontent.com";
var AUD = "pulso-motor-radar";
var REPO = "vbocetto-blip/estructura-dashboard-automotriz";
var json = /* @__PURE__ */ __name2((o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }), "json");
var b64u = /* @__PURE__ */ __name2((s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0)), "b64u");
var jwks = null;
var jwksAt = 0;
async function verificarGitHub(request) {
  const m = (request.headers.get("authorization") || "").match(/^Bearer\s+([\w-]+\.[\w-]+\.[\w-]+)$/);
  if (!m) return null;
  const [h, p, sig] = m[1].split(".");
  let head, pay;
  try {
    head = JSON.parse(new TextDecoder().decode(b64u(h)));
    pay = JSON.parse(new TextDecoder().decode(b64u(p)));
  } catch {
    return null;
  }
  if (head.alg !== "RS256") return null;
  if (!jwks || Date.now() - jwksAt > 36e5 || !jwks.find((k) => k.kid === head.kid)) {
    const r = await fetch(ISS + "/.well-known/jwks");
    if (!r.ok) return null;
    jwks = (await r.json()).keys || [];
    jwksAt = Date.now();
  }
  const jwk = jwks.find((k) => k.kid === head.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(sig), new TextEncoder().encode(h + "." + p));
  const t = Date.now() / 1e3;
  const aud = Array.isArray(pay.aud) ? pay.aud : [pay.aud];
  if (!ok || pay.iss !== ISS || !aud.includes(AUD) || pay.repository !== REPO || !(pay.exp > t) || pay.nbf && pay.nbf > t + 60) return null;
  return pay;
}
__name(verificarGitHub, "verificarGitHub");
__name2(verificarGitHub, "verificarGitHub");
var ID_OK = /^(ya|ml)\d{5,15}$/;
var TXT = /* @__PURE__ */ __name2((v, n = 160) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n), "TXT");
var NUM = /* @__PURE__ */ __name2((v) => Number.isFinite(Number(v)) && v !== null && v !== "" ? Math.round(Number(v)) : null, "NUM");
function limpiar(x) {
  return {
    marca: TXT(x.marca, 40),
    modelo: TXT(x.modelo, 50),
    ver: TXT(x.ver, 120),
    anio: NUM(x.anio),
    km: NUM(x.km),
    precio: NUM(x.precio),
    comuna: TXT(x.comuna, 40),
    src: x.src === "Mercado Libre" ? "Mercado Libre" : "Yapo",
    url: /^https:\/\/[^\s<>"]{8,300}$/.test(x.url || "") ? x.url : "",
    perfil: TXT(x.perfil, 20),
    motor: "Consignar",
    ruta: TXT(x.ruta, 40),
    med: NUM(x.med),
    n: NUM(x.n),
    medFuente: TXT(x.medFuente, 120),
    ganancia: NUM(x.ganancia),
    segmento: TXT(x.segmento, 2),
    puntaje: Math.max(0, Math.min(100, NUM(x.puntaje) || 0)),
    puntajeDet: TXT(x.puntajeDet, 200),
    senal: TXT(x.senal, 160),
    diasPublicado: NUM(x.diasPublicado),
    precioInicial: NUM(x.precioInicial)
  };
}
__name(limpiar, "limpiar");
__name2(limpiar, "limpiar");
var MERCADO = ["precio", "km", "med", "n", "medFuente", "ganancia", "segmento", "puntaje", "puntajeDet", "senal", "diasPublicado"];
async function ingestaRadar(request, env2) {
  if (request.method !== "POST") return json({ error: "metodo" }, 405);
  const gh = await verificarGitHub(request);
  if (!gh) return json({ error: "sin_permiso" }, 403);
  let b;
  try {
    b = await request.json();
  } catch {
    return json({ error: "json_invalido" }, 400);
  }
  const ciudad = String(env2.CIUDAD || "ansar").toLowerCase();
  if (b.ciudad !== ciudad) return json({ error: "ciudad_distinta", esperada: ciudad }, 400);
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(b.fecha || "") ? b.fecha : (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const items = (Array.isArray(b.items) ? b.items : []).filter((x) => x && ID_OK.test(x.id)).slice(0, 400);
  const fuentesOk = new Set((b.fuentesOk || []).filter((s) => s === "Yapo" || s === "Mercado Libre"));
  const vistos = new Set((Array.isArray(b.vistos) ? b.vistos : []).filter((x) => ID_OK.test(x)));
  const t = (/* @__PURE__ */ new Date()).toISOString(), por = "radar-auto";
  const existentes = /* @__PURE__ */ new Map(), porUrl = /* @__PURE__ */ new Map();
  const ALT = /* @__PURE__ */ __name2((id) => id.replace(/^ml(?=\d)/, "ml-").replace(/^ya(?=\d)/, "yp-"), "ALT");
  const ids = [...new Set(items.flatMap((x) => [x.id, ALT(x.id)]))], urls = items.map((x) => x.url).filter(Boolean);
  for (let i = 0; i < ids.length; i += 80) {
    const sl = ids.slice(i, i + 80);
    const rs = await env2.DB.prepare(`SELECT col,id,data,deleted FROM docs WHERE col IN ('radar','virtual') AND id IN (${sl.map(() => "?").join(",")})`).bind(...sl).all();
    for (const r of rs.results || []) existentes.set(r.id, r);
  }
  for (let i = 0; i < urls.length; i += 80) {
    const sl = urls.slice(i, i + 80);
    const rs = await env2.DB.prepare(`SELECT col,id,data,deleted FROM docs WHERE col IN ('radar','virtual') AND json_extract(data,'$.url') IN (${sl.map(() => "?").join(",")})`).bind(...sl).all();
    for (const r of rs.results || []) {
      try {
        porUrl.set(JSON.parse(r.data).url, r);
      } catch {
      }
    }
  }
  const stmts = [];
  let nuevos = 0, actualizados = 0, bajas = 0;
  const INS = "INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES ('radar',?,?,1,?,?,0)";
  const UPD = "UPDATE docs SET data=json_patch(data, ?), version=version+1, updated_at=?, updated_by=? WHERE col=? AND id=? AND deleted=0";
  for (const raw of items) {
    const x = limpiar(raw);
    const prev = existentes.get(raw.id) || existentes.get(ALT(raw.id)) || x.url && porUrl.get(x.url);
    if (prev && prev.deleted) continue;
    if (!prev) {
      const d = { ...x, fechaRadar: fecha, primerRadar: fecha, lote: "auto-" + fecha, critVersion: 3, origen: "Radar autom\xE1tico", estadoAviso: "publicado" };
      if (x.puntaje >= 75) d.banderaHoy = fecha;
      if (x.diasPublicado != null && x.diasPublicado <= 2) d.avisoNuevo = fecha;
      stmts.push(env2.DB.prepare(INS).bind(raw.id, JSON.stringify(d), t, por));
      nuevos++;
      continue;
    }
    let p0 = {};
    try {
      p0 = JSON.parse(prev.data);
    } catch {
    }
    const libre = (p0.nivel == null || p0.nivel === "") && !p0.noContactar;
    const patch = { fechaRadar: fecha, repetido: true };
    for (const k of MERCADO) if (x[k] != null && x[k] !== "") patch[k] = x[k];
    if (Number(p0.precio) > 0 && x.precio && x.precio < Number(p0.precio)) {
      patch.senal = ["baj\xF3 de " + Number(p0.precio).toLocaleString("es-CL") + " a " + x.precio.toLocaleString("es-CL"), x.senal].filter(Boolean).join(" \xB7 ");
      bajas++;
    }
    if (libre) {
      if (x.ruta) patch.ruta = x.ruta;
      if (x.puntaje >= 75) patch.banderaHoy = fecha;
      else if (String(p0.lote || "").startsWith("auto-") && p0.banderaHoy) patch.banderaHoy = "";
    }
    if (p0.estadoAviso === "no publicado" && String(p0.lote || "").startsWith("auto-")) patch.estadoAviso = "publicado";
    stmts.push(env2.DB.prepare(UPD).bind(JSON.stringify(patch), t, por, prev.col, prev.id));
    actualizados++;
  }
  let retirados = 0;
  if (vistos.size) {
    const rs = await env2.DB.prepare("SELECT col,id,json_extract(data,'$.src') AS src FROM docs WHERE col IN ('radar','virtual') AND deleted=0 AND json_extract(data,'$.lote') LIKE 'auto-%' AND json_extract(data,'$.nivel') IS NULL AND COALESCE(json_extract(data,'$.estadoAviso'),'')<>'no publicado'").all();
    for (const r of rs.results || []) {
      if (!fuentesOk.has(r.src) || vistos.has(r.id)) continue;
      stmts.push(env2.DB.prepare(UPD).bind(JSON.stringify({ estadoAviso: "no publicado", verificadoEn: fecha }), t, por, r.col, r.id));
      retirados++;
    }
  }
  const resumen = { fecha, hora: t, nuevos, actualizados, bajas, retirados, recibidos: items.length, fuentesOk: [...fuentesOk], run: gh.run_id || null };
  stmts.push(env2.DB.prepare("INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES ('config','radarAuto',?,1,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, version=docs.version+1, updated_at=excluded.updated_at, updated_by=excluded.updated_by, deleted=0").bind(JSON.stringify(resumen), t, por));
  stmts.push(env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(t, por, "radar_auto", "radar", `${nuevos}+${actualizados}-${retirados}`));
  for (let i = 0; i < stmts.length; i += 90) await env2.DB.batch(stmts.slice(i, i + 90));
  return json({ ok: true, ...resumen });
}
__name(ingestaRadar, "ingestaRadar");
__name2(ingestaRadar, "ingestaRadar");
var json2 = /* @__PURE__ */ __name2((o, s = 200, extra = {}) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } }), "json");
var norm2 = /* @__PURE__ */ __name2((s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, ""), "norm");
var TXT2 = /* @__PURE__ */ __name2((v, n = 60) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n), "TXT");
var PISO = 15e5;
var AVISO_A_VENTA = 0.95;
var listo = false;
async function init(env2) {
  if (listo) return;
  await env2.DB.batch([
    env2.DB.prepare("CREATE TABLE IF NOT EXISTS mercado_idx (k TEXT PRIMARY KEY, marca TEXT, modelo TEXT, anio INTEGER, n INTEGER, p25 INTEGER, p50 INTEGER, p75 INTEGER, km INTEGER, dias INTEGER, fuente TEXT, fecha TEXT)"),
    env2.DB.prepare("CREATE TABLE IF NOT EXISTS tasador_cfg (clave TEXT PRIMARY KEY, valor TEXT NOT NULL)"),
    env2.DB.prepare("CREATE TABLE IF NOT EXISTS informes (id TEXT PRIMARY KEY, data TEXT NOT NULL, creado TEXT NOT NULL, por TEXT)")
  ]);
  listo = true;
}
__name(init, "init");
__name2(init, "init");
var clave = /* @__PURE__ */ __name2((marca, modelo, anio) => norm2(marca) + "|" + norm2(modelo) + "|" + anio, "clave");
async function recibirIndice(request, env2, verificar) {
  if (request.method !== "POST") return json2({ error: "metodo" }, 405);
  if (!await verificar(request)) return json2({ error: "sin_permiso" }, 403);
  await init(env2);
  let b;
  try {
    b = await request.json();
  } catch {
    return json2({ error: "json_invalido" }, 400);
  }
  const filas = (Array.isArray(b.filas) ? b.filas : []).slice(0, 6e3);
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(b.fecha || "") ? b.fecha : (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const N = /* @__PURE__ */ __name2((v) => Number.isFinite(Number(v)) ? Math.round(Number(v)) : null, "N");
  const st = [];
  for (const f of filas) {
    const anio = N(f.anio);
    if (!f.marca || !f.modelo || !anio || !(N(f.n) >= 3) || !(N(f.p50) > 0)) continue;
    st.push(env2.DB.prepare("INSERT INTO mercado_idx (k,marca,modelo,anio,n,p25,p50,p75,km,dias,fuente,fecha) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n,p25=excluded.p25,p50=excluded.p50,p75=excluded.p75,km=excluded.km,dias=excluded.dias,fuente=excluded.fuente,fecha=excluded.fecha,marca=excluded.marca,modelo=excluded.modelo").bind(clave(f.marca, f.modelo, anio), TXT2(f.marca, 40), TXT2(f.modelo, 50), anio, N(f.n), N(f.p25), N(f.p50), N(f.p75), N(f.km), N(f.dias), TXT2(f.fuente, 80), fecha));
  }
  for (let i = 0; i < st.length; i += 90) await env2.DB.batch(st.slice(i, i + 90));
  await env2.DB.prepare("DELETE FROM mercado_idx WHERE fecha < ?").bind(new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10)).run();
  return json2({ ok: true, filas: st.length });
}
__name(recibirIndice, "recibirIndice");
__name2(recibirIndice, "recibirIndice");
async function precio(env2, marcaTxt, modeloTxt, anioTxt, kmTxt) {
  await init(env2);
  const rc = reconocer(marcaTxt, modeloTxt);
  const marca = rc.marca || TXT2(marcaTxt, 40), modelo = rc.modelo || TXT2(modeloTxt, 50), anio = parseInt(anioTxt, 10) || 0;
  const km = parseInt(String(kmTxt || "").replace(/\D/g, ""), 10) || null;
  if (!marca || !modelo || !anio) return { ok: false, motivo: "faltan_datos" };
  const ks = [anio, anio - 1, anio + 1].map((a) => clave(marca, modelo, a));
  const rs = await env2.DB.prepare("SELECT * FROM mercado_idx WHERE k IN (?,?,?)").bind(...ks).all();
  const filas = rs.results || [];
  const exacto = filas.find((f2) => f2.anio === anio);
  let base, nivel;
  if (exacto && exacto.n >= 5) {
    base = exacto;
    nivel = "mismo a\xF1o";
  } else if (filas.length) {
    const tot = filas.reduce((s, f2) => s + f2.n, 0);
    const corr = /* @__PURE__ */ __name2((f2) => 1 + (f2.anio - anio) * -0.06, "corr");
    const pond = /* @__PURE__ */ __name2((k) => Math.round(filas.reduce((s, f2) => s + f2[k] * corr(f2) * f2.n, 0) / tot), "pond");
    base = { n: tot, p25: pond("p25"), p50: pond("p50"), p75: pond("p75"), km: Math.round(filas.reduce((s, f2) => s + (f2.km || 0) * f2.n, 0) / tot) || null, dias: exacto ? exacto.dias : null, fuente: filas.map((f2) => f2.fuente).filter(Boolean)[0] || "", fecha: filas[0].fecha };
    nivel = exacto ? "mismo a\xF1o + a\xF1os vecinos" : "a\xF1os vecinos (ajustado)";
  } else return { ok: false, motivo: "sin_datos", vehiculo: { marca, modelo, anio } };
  let ajKm = 0;
  if (km && base.km) ajKm = Math.max(-0.12, Math.min(0.12, (base.km - km) / 1e4 * 0.012));
  const f = /* @__PURE__ */ __name2((v) => v ? Math.round(v * (1 + ajKm) / 1e4) * 1e4 : null, "f");
  const publicar = f(base.p50), venta = Math.round(publicar * AVISO_A_VENTA / 1e4) * 1e4;
  const confianza = base.n >= 15 && nivel === "mismo a\xF1o" ? "alta" : base.n >= 6 ? "media" : "baja";
  return {
    ok: true,
    vehiculo: { marca, modelo, anio, km, tipo: rc.tipo || null },
    mercado: { n: base.n, nivel, p25: f(base.p25), p50: publicar, p75: f(base.p75), kmMercado: base.km, ajusteKm: Math.round(ajKm * 1e3) / 10, dias: base.dias, fuente: base.fuente, fecha: base.fecha, confianza },
    negocio: { publicar, ventaProbable: venta, compraMax: venta - PISO, piso: PISO, rangoDueno: [f(base.p25), publicar] }
  };
}
__name(precio, "precio");
__name2(precio, "precio");
var PAT_OK = /^([A-Z]{4}\d{2}|[A-Z]{2}\d{4}|[A-Z]{3}\d{2,3})$/;
async function patente(env2, ppu) {
  await init(env2);
  const r0 = await env2.DB.prepare("SELECT valor FROM tasador_cfg WHERE clave='apify'").first();
  if (!r0) return { ok: false, motivo: "sin_proveedor" };
  const PROV = [
    { act: "datacach~patentes-chile", body: { search_type: "vehiculo", search_terms: [ppu] } },
    { act: "scraperschile~patente-chile", body: { queries: [{ searchType: "vehiculo", term: ppu }] } }
  ];
  let r, detalle = "";
  for (const p of PROV) {
    r = await fetch("https://api.apify.com/v2/acts/" + p.act + "/run-sync-get-dataset-items?timeout=90", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + r0.valor },
      body: JSON.stringify(p.body)
    });
    if (r.ok) {
      const l = await r.clone().json().catch(() => []);
      if (Array.isArray(l) && l.length) break;
      detalle = p.act + ": sin resultado";
      continue;
    }
    try {
      const e = await r.clone().json();
      detalle = TXT2(p.act + " \xB7 " + ((e.error || {}).type || "") + ": " + ((e.error || {}).message || ""), 200);
    } catch {
      detalle = p.act + " \xB7 HTTP " + r.status;
    }
    if (r.status === 401 || r.status === 402) break;
  }
  if (!r.ok) return { ok: false, motivo: "proveedor_" + r.status, detalle };
  const lista = await r.json().catch(() => []);
  const x = Array.isArray(lista) ? lista[0] : null;
  if (!x) return { ok: false, motivo: "no_encontrada", detalle };
  const hallar = /* @__PURE__ */ __name2((o, d) => {
    if (!o || typeof o !== "object" || d > 3) return null;
    if (o.marca || o.modelo) return o;
    for (const [k, val] of Object.entries(o)) {
      if (/propietario|owner|rut/i.test(k)) continue;
      const h = hallar(val, d + 1);
      if (h) return h;
    }
    return null;
  }, "hallar");
  const v = hallar(x, 0);
  if (!v) return { ok: false, motivo: "no_encontrada", detalle };
  if (!v.multas && x.multas) v.multas = x.multas;
  if (!v.revision_tecnica && x.revision_tecnica) v.revision_tecnica = x.revision_tecnica;
  const mm = v.multas;
  const multas = Array.isArray(mm) ? mm.length : mm && Array.isArray(mm.multas_items) ? mm.multas_items.length : null;
  const rt = v.revision_tecnica && v.revision_tecnica.mes_de_revision ? TXT2(v.revision_tecnica.mes_de_revision, 30) : "";
  return { ok: true, auto: { patente: ppu, tipo: TXT2(v.tipo, 30), marca: TXT2(v.marca, 40), modelo: TXT2(v.modelo, 60), anio: parseInt(v.ano || v.anio || v.year, 10) || null, color: TXT2(v.color, 30), combustible: TXT2(v.combustible, 20), procedencia: TXT2(v.procedencia, 30), fabricante: TXT2(v.fabricante, 40), revision: rt, multas } };
}
__name(patente, "patente");
__name2(patente, "patente");
async function rutasTasador(path, request, env2, u, url) {
  await init(env2);
  if (path === "tasador/estado") {
    const r = await env2.DB.prepare("SELECT COUNT(*) AS n FROM tasador_cfg WHERE clave='apify'").first();
    const i = await env2.DB.prepare("SELECT COUNT(*) AS n, MAX(fecha) AS f FROM mercado_idx").first();
    return json2({ conPatente: !!(r && r.n), indice: i ? i.n : 0, actualizado: i ? i.f : null, admin: u.rol === "admin" });
  }
  if (path === "tasador/modelos" && request.method === "GET") {
    const rs = await env2.DB.prepare("SELECT marca, modelo, MIN(anio) AS desde, MAX(anio) AS hasta, SUM(n) AS n FROM mercado_idx GROUP BY lower(marca), lower(modelo) ORDER BY SUM(n) DESC LIMIT 1500").all();
    return json2({ modelos: rs.results || [] }, 200, { "cache-control": "private, max-age=3600" });
  }
  if (path === "tasador/precio" && request.method === "GET") {
    const q = /* @__PURE__ */ __name2((k) => (url.searchParams.get(k) || "").slice(0, 40), "q");
    return json2(await precio(env2, q("marca"), q("modelo"), q("anio"), q("km")));
  }
  if (path === "tasador/patente" && request.method === "POST") {
    let b;
    try {
      b = await request.json();
    } catch {
      return json2({ error: "json_invalido" }, 400);
    }
    const ppu = String(b.patente || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!PAT_OK.test(ppu)) return json2({ ok: false, motivo: "patente_invalida" }, 400);
    const p = await patente(env2, ppu);
    await env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind((/* @__PURE__ */ new Date()).toISOString(), u.email, "tasador_patente", "tasador", ppu.slice(0, 2) + "****").run();
    if (!p.ok) return json2(p);
    const pr = p.auto.marca && p.auto.anio ? await precio(env2, p.auto.marca, p.auto.modelo, p.auto.anio, b.km) : null;
    return json2({ ...p, precio: pr });
  }
  if (path === "tasador/clave" && request.method === "POST") {
    if (u.rol !== "admin") return json2({ error: "sin_permiso" }, 403);
    let b;
    try {
      b = await request.json();
    } catch {
      return json2({ error: "json_invalido" }, 400);
    }
    const k = String(b.clave || "").trim();
    if (!k) {
      await env2.DB.prepare("DELETE FROM tasador_cfg WHERE clave='apify'").run();
      return json2({ ok: true, borrada: true });
    }
    if (!/^[A-Za-z0-9_\-]{20,120}$/.test(k)) return json2({ error: "clave_invalida" }, 400);
    await env2.DB.batch([
      env2.DB.prepare("INSERT INTO tasador_cfg (clave,valor) VALUES ('apify',?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor").bind(k),
      env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion) VALUES (?,?,?)").bind((/* @__PURE__ */ new Date()).toISOString(), u.email, "tasador_clave")
    ]);
    return json2({ ok: true });
  }
  if (path === "tasador/informe" && request.method === "POST") {
    let b;
    try {
      b = await request.json();
    } catch {
      return json2({ error: "json_invalido" }, 400);
    }
    const pr = await precio(env2, b.marca, b.modelo, b.anio, b.km);
    if (!pr.ok) return json2(pr, 400);
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, "0")).join("");
    const data = { vehiculo: pr.vehiculo, rango: pr.negocio.rangoDueno, publicar: pr.negocio.publicar, n: pr.mercado.n, dias: pr.mercado.dias, confianza: pr.mercado.confianza, fecha: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), asesor: TXT2(String(u.nombre || "").split(" ")[0], 30), ciudad: String(env2.CIUDAD || "copiapo") };
    await env2.DB.prepare("INSERT INTO informes (id,data,creado,por) VALUES (?,?,?,?)").bind(id, JSON.stringify(data), (/* @__PURE__ */ new Date()).toISOString(), u.email).run();
    return json2({ ok: true, id, link: url.origin + "/informe.html?i=" + id });
  }
  return json2({ error: "no_encontrado" }, 404);
}
__name(rutasTasador, "rutasTasador");
__name2(rutasTasador, "rutasTasador");
async function informePublico(request, env2) {
  await init(env2);
  const id = new URL(request.url).searchParams.get("i") || "";
  if (!/^[0-9a-f]{24}$/.test(id)) return json2({ error: "no_encontrado" }, 404);
  const r = await env2.DB.prepare("SELECT data FROM informes WHERE id=? AND creado>?").bind(id, new Date(Date.now() - 30 * 864e5).toISOString()).first();
  if (!r) return json2({ error: "no_encontrado" }, 404);
  return json2(JSON.parse(r.data), 200, { "cache-control": "private, max-age=300" });
}
__name(informePublico, "informePublico");
__name2(informePublico, "informePublico");
var OPC = {
  estado: ["impecable", "detalles", "reparar"],
  publicado: ["no", "reciente", "parado"],
  cuando: ["mes", "1a3", "viendo"],
  motivo: ["cambio", "dinero", "nouso", "otro"],
  prioridad: ["precio", "rapidez", "tramites", "seguridad"],
  titular: ["si", "familiar", "no"],
  prenda: ["no", "si", "nose"],
  cambio: ["si", "quizas", "no"],
  modalidad: ["presencial", "virtual", "llamada"],
  franja: ["manana", "tarde", "sabado"]
};
var TXT3 = {
  estado: { impecable: "impecable", detalles: "con detalles menores", reparar: "necesita reparaciones" },
  publicado: { no: "sin publicar", reciente: "publicado hace menos de 1 mes", parado: "publicado hace m\xE1s de 1 mes" },
  cuando: { mes: "vende este mes", "1a3": "vende en 1 a 3 meses", viendo: "est\xE1 viendo opciones" },
  motivo: { cambio: "quiere cambiar de auto", dinero: "necesita el dinero", nouso: "ya no lo usa", otro: "otro motivo" },
  prioridad: { precio: "prioriza el mejor precio", rapidez: "prioriza vender r\xE1pido", tramites: "no quiere hacer tr\xE1mites", seguridad: "prioriza la seguridad" },
  titular: { si: "a su nombre", familiar: "de un familiar", no: "no est\xE1 a su nombre" },
  prenda: { no: "sin prenda", si: "con prenda", nose: "no sabe si tiene prenda" },
  cambio: { si: "quiere recibir otro auto", quizas: "quiz\xE1s recibe otro auto", no: "" },
  modalidad: { presencial: "trae el auto a Ansar", virtual: "parte a distancia (fotos y videollamada)", llamada: "quiere que lo llamen primero" },
  franja: { manana: "en la ma\xF1ana", tarde: "en la tarde", sabado: "el s\xE1bado" }
};
var clp = /* @__PURE__ */ __name2((n) => "$" + Math.round(n).toLocaleString("es-CL"), "clp");
var auto = /* @__PURE__ */ __name2((d) => [d.marca, d.modelo].filter(Boolean).join(" ") + (d.anio ? " " + d.anio : ""), "auto");
var ARQ = [
  {
    id: "estancado",
    si: /* @__PURE__ */ __name2((d) => d.publicado === "parado", "si"),
    cliente: { nombre: "Listo para delegar", plan: "Ya lo intentaste por tu cuenta: nosotros lo publicamos, atendemos a los interesados y hacemos los tr\xE1mites." },
    interno: {
      nombre: "Aviso estancado",
      motor: "CONSIGNAR",
      valora: "Que por fin se venda, sin seguir atendiendo curiosos.",
      argumento: "Lleva m\xE1s de un mes publicado: casi siempre es precio o exposici\xF3n. Mu\xE9strale c\xF3mo lo publicar\xEDa Ansar y acuerda un rango realista con la tasaci\xF3n.",
      objecion: ["Si no se vendi\xF3 solo, \xBFpor qu\xE9 con ustedes s\xED?", "Explica qu\xE9 cambia (fotos, publicaci\xF3n, atenci\xF3n a interesados, financiamiento al comprador si aplica) y acuerden el precio con comparables. Sin prometer plazo."]
    }
  },
  {
    id: "explorador",
    si: /* @__PURE__ */ __name2((d) => d.cuando === "viendo", "si"),
    cliente: { nombre: "Explorando opciones", plan: "Sin compromiso: con una tasaci\xF3n referencial decides con un n\xFAmero real." },
    interno: {
      nombre: "Explorando",
      motor: "CONSIGNAR",
      valora: "Informaci\xF3n clara antes de decidir.",
      argumento: "Ofrece la tasaci\xF3n referencial sin compromiso. No presiones: el objetivo de hoy es la visita, no la firma.",
      objecion: ["Todav\xEDa no estoy seguro de vender.", "No tiene que decidir hoy: la tasaci\xF3n es referencial y sin costo. Con el n\xFAmero decide. Si no agenda, seguimiento con fecha (d\xEDa 3 y 7)."]
    }
  },
  {
    id: "cambio",
    si: /* @__PURE__ */ __name2((d) => d.motivo === "cambio" || d.cambio === "si", "si"),
    cliente: { nombre: "Va por su pr\xF3ximo auto", plan: "Vendemos el tuyo y te ayudamos a elegir el siguiente, en el mismo lugar." },
    interno: {
      nombre: "Cambia de auto",
      motor: "CONSIGNAR + RETOMA",
      valora: "Resolver la venta y la compra en un solo lugar.",
      argumento: "Amarra la consignaci\xF3n con su pr\xF3ximo auto: en la visita tasas el suyo y le muestras unidades disponibles que calcen, con cuota referencial si la pide.",
      objecion: ["Primero quiero ver qu\xE9 auto me llevo.", "Lo ven en la misma visita: tasaci\xF3n del suyo y opciones disponibles. Cuota y tasaci\xF3n siempre referenciales."]
    }
  },
  {
    id: "liquidez",
    si: /* @__PURE__ */ __name2((d) => d.motivo === "dinero", "si"),
    cliente: { nombre: "Busca vender con agilidad", plan: "Te damos un rango de precio claro para que se venda lo antes posible." },
    interno: {
      nombre: "Necesita liquidez",
      motor: "CONSIGNAR",
      valora: "Tener el dinero pronto.",
      argumento: "S\xE9 honesto: la consignaci\xF3n depende de encontrar comprador. Un precio de salida bien puesto es lo que m\xE1s acelera. No prometas fecha.",
      objecion: ["\xBFCu\xE1nto se demora en venderse?", "Depende del modelo y del precio. Con la tasaci\xF3n le das un rango y una estrategia de precio, sin prometer plazo."]
    }
  },
  {
    id: "delegador",
    si: /* @__PURE__ */ __name2((d) => d.prioridad === "tramites" || d.prioridad === "seguridad", "si"),
    cliente: { nombre: "Cero complicaciones", plan: "T\xFA firmas el mandato; nosotros publicamos, mostramos y hacemos los tr\xE1mites." },
    interno: {
      nombre: "Quiere cero tr\xE1mites",
      motor: "CONSIGNAR",
      valora: "Que otro se encargue de todo, con seguridad.",
      argumento: "Explica el mandato paso a paso: qui\xE9n muestra el auto, c\xF3mo se filtra a los interesados y c\xF3mo y cu\xE1ndo se le paga.",
      objecion: ["\xBFEs seguro dejar el auto?", "Mu\xE9strale el mandato antes de firmar: qu\xE9 cubre, qui\xE9n puede mostrar el auto y c\xF3mo se le paga. Que lo lea con calma."]
    }
  },
  {
    id: "decidido",
    si: /* @__PURE__ */ __name2(() => true, "si"),
    cliente: { nombre: "Vendedor decidido", plan: "Vamos directo: tasaci\xF3n y, si te acomoda el rango, dejamos todo listo para publicar." },
    interno: {
      nombre: "Vendedor decidido",
      motor: "CONSIGNAR",
      valora: "Avanzar r\xE1pido.",
      argumento: "Ve directo a la tasaci\xF3n y deja el mandato listo en la misma visita si acuerdan rango.",
      objecion: ["\xBFPor qu\xE9 me tasan menos de lo que espero?", "Usa el framework TASA del Playbook: comparables reales y rango acordado, no un n\xFAmero impuesto."]
    }
  }
];
function puntaje(d) {
  const det = [];
  det.push(["urgencia", { mes: 25, "1a3": 15, viendo: 5 }[d.cuando] || 0]);
  const firma = d.titular === "si" ? d.prenda === "no" ? 20 : 14 : d.titular === "familiar" ? 10 : 0;
  det.push(["puede firmar", firma]);
  const senal = ({ parado: 12, reciente: 8, no: 4 }[d.publicado] || 0) + ({ tramites: 8, seguridad: 8, rapidez: 5, precio: 4 }[d.prioridad] || 0);
  det.push(["se\xF1al de consignaci\xF3n", senal]);
  det.push(["siguiente paso", { presencial: d.franja ? 20 : 16, virtual: 14, llamada: 6 }[d.modalidad] || 0]);
  det.push(["retoma", { si: 5, quizas: 3 }[d.cambio] || 0]);
  det.push(["contacto", /^569\d{8}$/.test(d.tel || "") && d.comuna ? 10 : d.tel ? 5 : 0]);
  const total = det.reduce((a, x) => a + x[1], 0);
  return { puntaje: total, puntajeDet: det.map((x) => `${x[0]} ${x[1]}`).join(" + "), etiqueta: total >= 75 ? "CALIENTE" : total >= 50 ? "TIBIO" : "FR\xCDO" };
}
__name(puntaje, "puntaje");
__name2(puntaje, "puntaje");
function checklist(d) {
  return [
    { k: "titular", t: "Quien firma es el due\xF1o", ok: d.titular === "si" },
    { k: "prenda", t: "Prenda aclarada", ok: d.prenda === "no" },
    { k: "estado", t: "Estado del auto declarado", ok: !!d.estado },
    { k: "precio", t: "Expectativa de precio conocida", ok: !!d.precioEsperado },
    { k: "visita", t: d.cita ? "Cita agendada por el cliente" : "Tasaci\xF3n con d\xEDa propuesto", ok: !!d.cita || (d.modalidad === "presencial" || d.modalidad === "virtual") && !!d.franja },
    { k: "docs", t: "Documentos pedidos (padr\xF3n, anotaciones, revisi\xF3n t\xE9cnica, permiso)", ok: false },
    { k: "rango", t: "Rango de precio acordado en la tasaci\xF3n", ok: false }
  ];
}
__name(checklist, "checklist");
__name2(checklist, "checklist");
function posicionPrecio(precio2, m) {
  if (!precio2 || !m || !m.mediana) return null;
  const dif = Math.round((precio2 / m.mediana - 1) * 100);
  const n = m.nCercanos >= 3 ? m.nCercanos : m.nModelo;
  const zona = dif > 8 ? "sobre" : dif < -8 ? "bajo" : "en";
  return {
    dif,
    zona,
    n,
    txtCliente: zona === "en" ? "Tu precio est\xE1 en l\xEDnea con el mercado." : `Tu precio est\xE1 ${Math.abs(dif)}% ${zona} la mediana de avisos parecidos.`,
    txtInterno: zona === "en" ? `est\xE1 en la mediana de ${n} avisos parecidos (${clp(m.mediana)})` : `est\xE1 ${Math.abs(dif)}% ${zona} la mediana de ${n} avisos parecidos (${clp(m.mediana)})`
  };
}
__name(posicionPrecio, "posicionPrecio");
__name2(posicionPrecio, "posicionPrecio");
function perfilConsigna(d) {
  d = d || {};
  const a = ARQ.find((x) => x.si(d));
  const cl = checklist(d), hechos = cl.filter((x) => x.ok).length;
  const avance = Math.round(hechos / cl.length * 100);
  const rasgos = [];
  if (d.marca || d.modelo) rasgos.push(auto(d));
  if (d.km) rasgos.push(Number(d.km).toLocaleString("es-CL") + " km");
  ["estado", "publicado", "cuando", "motivo", "prioridad", "titular", "prenda", "cambio"].forEach((k) => {
    const t = TXT3[k][d[k]];
    if (t) rasgos.push(t);
  });
  const alertas = [];
  const vh = d.vehiculo;
  if (vh && vh.estado === "desconocido") alertas.push(`Veh\xEDculo no verificado: escribi\xF3 \u201C${vh.original || auto(d)}\u201D y no calza con ninguna marca conocida${d.tipoDeclarado ? " (dijo que es " + d.tipoDeclarado + ")" : ""}. Confirma marca, modelo y versi\xF3n en la primera llamada.`);
  else if (vh && vh.estado === "marca") alertas.push(`Modelo no reconocido: ${vh.marca} \u201C${d.modelo}\u201D${d.tipoDeclarado ? ", dijo que es " + d.tipoDeclarado : ""}. Confirma modelo y versi\xF3n antes de tasar.`);
  if (d.mercado && d.mercado.nivel === "tipo") alertas.push(`Sin avisos de su modelo: se le compar\xF3 con ${d.mercado.n} ${d.mercado.tipo || "autos"} de a\xF1os cercanos${d.mercado.similares && d.mercado.similares.length ? " (" + d.mercado.similares.map((s) => s.auto).join(", ") + ")" : ""}.`);
  if (d.km && d.mercado && d.mercado.kmMediana) {
    const r = Math.round((d.km / d.mercado.kmMediana - 1) * 100);
    if (Math.abs(r) >= 15) alertas.push(`Kilometraje ${Math.abs(r)}% ${r < 0 ? "bajo" : "sobre"} la mediana de los parecidos (${Number(d.mercado.kmMediana).toLocaleString("es-CL")} km): ${r < 0 ? "\xFAsalo como argumento de precio" : "consid\xE9ralo en la tasaci\xF3n"}.`);
  }
  if (d.titular === "no") alertas.push("No est\xE1 a su nombre: confirma qui\xE9n firma (el due\xF1o o alguien con poder) antes de agendar.");
  if (d.titular === "familiar") alertas.push("Es de un familiar: que venga el titular a firmar o alguien con poder.");
  if (d.prenda === "si" || d.prenda === "nose") alertas.push("Pide el certificado de anotaciones para ver la prenda antes de la tasaci\xF3n.");
  if (d.estado === "reparar") alertas.push("Necesita reparaciones: se informa al comprador y se considera en la tasaci\xF3n.");
  if ((d.cambio === "si" || d.cambio === "quizas") && a.id !== "cambio") alertas.push("Tambi\xE9n le interesa recibir otro auto: lleva a la visita 2 o 3 unidades disponibles que calcen (RETOMA).");
  const pos = posicionPrecio(d.precioEsperado, d.mercado);
  if (pos) alertas.push(`Espera ${clp(d.precioEsperado)}: ${pos.txtInterno}. El cliente ya vio este dato en el formulario.`);
  else if (d.precioEsperado) alertas.push(`Espera ${clp(d.precioEsperado)}: rev\xEDsalo contra comparables antes de hablar de precio.`);
  const nom = String(d.nombre || "").trim().split(/\s+/)[0];
  const fr = TXT3.franja[d.franja] || "";
  let pregunta, paso, equipo;
  if (d.cuando === "viendo") {
    pregunta = `\xBFTe sirve una tasaci\xF3n referencial sin compromiso para que decidas con un n\xFAmero real?`;
    paso = "Ofrecer tasaci\xF3n sin compromiso; si no agenda, seguimiento en 3 d\xEDas.";
  } else if (d.cita && d.modalidad === "presencial") {
    const cuando = `${fechaLarga(d.cita.fecha)} a las ${d.cita.hora}`;
    pregunta = `\xBFMe confirmas que vienes el ${cuando} a tasar tu auto?`;
    paso = `Confirmar hoy la cita del ${cuando} y pedir los documentos por WhatsApp.`;
  } else if (d.cita && d.modalidad === "virtual") {
    const cuando = `${fechaLarga(d.cita.fecha)} a las ${d.cita.hora}`;
    pregunta = `\xBFTe confirmo la videollamada del ${cuando}? Si puedes, m\xE1ndame antes 4 fotos del auto y una del tablero.`;
    paso = `Confirmar la videollamada del ${cuando}, pedir fotos y luego agendar la visita para firmar.`;
  } else if (d.modalidad === "presencial") {
    pregunta = `\xBFQu\xE9 d\xEDa de esta semana te acomoda traerlo a tasar${fr ? " " + fr : ""}?`;
    paso = `Confirmar d\xEDa y hora de tasaci\xF3n presencial${fr ? " (" + fr + ")" : ""} y pedir los documentos por WhatsApp.`;
  } else if (d.modalidad === "virtual") {
    pregunta = `\xBFMe mandas 4 fotos (frente, atr\xE1s y costados) y una del tablero con el kilometraje?`;
    paso = `Pedir fotos, dar rango referencial y agendar la visita para firmar${fr ? " (" + fr + ")" : ""}.`;
  } else {
    pregunta = `\xBFA qu\xE9 hora te puedo llamar hoy?`;
    paso = "Llamar hoy, precalificar y proponer dos horarios de tasaci\xF3n.";
  }
  equipo = d.modalidad === "presencial" ? "Piso" : "Virtual";
  const apertura = /* @__PURE__ */ __name2((yo) => `Hola${nom ? " " + nom : ""}, ${yo ? "soy " + yo + " de" : "te escribo de"} Ansar Automotriz. Recibimos tu solicitud para vender tu ${auto(d) || "auto"}. ${pregunta} La tasaci\xF3n es referencial hasta revisar el auto.`, "apertura");
  let pasoCliente;
  if (d.cita && d.modalidad === "presencial") pasoCliente = `Tasaci\xF3n en Ansar el ${fechaLarga(d.cita.fecha)} a las ${d.cita.hora}. Te escribimos por WhatsApp para confirmarla.`;
  else if (d.cita && d.modalidad === "virtual") pasoCliente = `Videollamada el ${fechaLarga(d.cita.fecha)} a las ${d.cita.hora}. Te escribimos por WhatsApp para confirmarla.`;
  else if (d.modalidad === "presencial") pasoCliente = `Tasaci\xF3n en Ansar${fr ? " " + fr : ""}. Te escribimos por WhatsApp para confirmar la hora.`;
  else if (d.modalidad === "virtual") pasoCliente = "Te pedimos unas fotos por WhatsApp, te damos un rango referencial y coordinamos la visita para firmar.";
  else if (d.modalidad === "llamada") pasoCliente = "Te llamamos en horario de atenci\xF3n para resolver tus dudas.";
  else pasoCliente = "";
  return {
    version: 2,
    arquetipo: a.id,
    cliente: { nombre: a.cliente.nombre, plan: a.cliente.plan, rasgos, avance, paso: pasoCliente },
    interno: {
      nombre: a.interno.nombre,
      motor: a.interno.motor + ((d.cambio === "si" || d.cambio === "quizas") && a.id !== "cambio" ? " + RETOMA" : ""),
      valora: a.interno.valora,
      argumento: a.interno.argumento,
      objecion: a.interno.objecion[0],
      respuesta: a.interno.objecion[1],
      proximoPaso: paso,
      equipo,
      alertas,
      checklist: cl,
      avance,
      pregunta,
      aperturaBase: apertura("")
    },
    apertura
  };
}
__name(perfilConsigna, "perfilConsigna");
__name2(perfilConsigna, "perfilConsigna");
var HORARIO_DEF = {
  dias: { 1: ["10:00", "19:00"], 2: ["10:00", "19:00"], 3: ["10:00", "19:00"], 4: ["10:00", "19:00"], 5: ["10:00", "19:00"], 6: ["10:00", "14:00"] },
  duracion: 60,
  cupos: 2,
  diasAdelante: 14,
  anticipacionMin: 120,
  bloqueos: ["2026-12-08", "2026-12-25", "2027-01-01"]
};
var DIA = ["domingo", "lunes", "martes", "mi\xE9rcoles", "jueves", "viernes", "s\xE1bado"];
var MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
var aMin = /* @__PURE__ */ __name2((h) => {
  const [a, b] = String(h).split(":").map(Number);
  return a * 60 + (b || 0);
}, "aMin");
var aHora = /* @__PURE__ */ __name2((m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"), "aHora");
var sumaDias = /* @__PURE__ */ __name2((f, n) => {
  const [y, m, d] = f.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}, "sumaDias");
var diaSemana = /* @__PURE__ */ __name2((f) => {
  const [y, m, d] = f.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}, "diaSemana");
var fechaLarga = /* @__PURE__ */ __name2((f) => {
  const [y, m, d] = f.split("-").map(Number);
  return `${DIA[diaSemana(f)]} ${d} de ${MES[m - 1]}`;
}, "fechaLarga");
function ahoraChile(fecha = /* @__PURE__ */ new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(fecha).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
__name(ahoraChile, "ahoraChile");
__name2(ahoraChile, "ahoraChile");
function normHorario(c) {
  c = c && typeof c === "object" ? c : {};
  const dias = {};
  const src = c.dias && typeof c.dias === "object" ? c.dias : HORARIO_DEF.dias;
  for (const k of Object.keys(src)) {
    const v = src[k];
    if (Array.isArray(v) && /^\d\d:\d\d$/.test(v[0]) && /^\d\d:\d\d$/.test(v[1]) && aMin(v[1]) > aMin(v[0])) dias[k] = [v[0], v[1]];
  }
  const num = /* @__PURE__ */ __name2((v, d, lo, hi) => {
    const n = parseInt(v, 10);
    return n >= lo && n <= hi ? n : d;
  }, "num");
  return {
    dias,
    duracion: num(c.duracion, HORARIO_DEF.duracion, 15, 240),
    cupos: num(c.cupos, HORARIO_DEF.cupos, 1, 20),
    diasAdelante: num(c.diasAdelante, HORARIO_DEF.diasAdelante, 1, 60),
    anticipacionMin: num(c.anticipacionMin, HORARIO_DEF.anticipacionMin, 0, 2880),
    bloqueos: Array.isArray(c.bloqueos) ? c.bloqueos.filter((x) => /^\d{4}-\d\d-\d\d$/.test(x)) : HORARIO_DEF.bloqueos
  };
}
__name(normHorario, "normHorario");
__name2(normHorario, "normHorario");
function diasDisponibles(cfg, ahora, tomados = {}) {
  cfg = normHorario(cfg);
  const hoy = ahora.slice(0, 10), limite = aMin(ahora.slice(11)) + cfg.anticipacionMin, out = [];
  for (let i = 0; i <= cfg.diasAdelante; i++) {
    const f = sumaDias(hoy, i), r = cfg.dias[diaSemana(f)];
    if (!r || cfg.bloqueos.includes(f)) continue;
    const horas = [];
    for (let m = aMin(r[0]); m + cfg.duracion <= aMin(r[1]); m += cfg.duracion) {
      const h = aHora(m), pasado = i === 0 ? m < limite : false, lleno = (tomados[f + " " + h] || 0) >= cfg.cupos;
      if (i * 1440 + m < limite) continue;
      horas.push({ hora: h, libre: !pasado && !lleno });
    }
    if (horas.length) out.push({ fecha: f, horas });
  }
  return out;
}
__name(diasDisponibles, "diasDisponibles");
__name2(diasDisponibles, "diasDisponibles");
function citaValida(cfg, fecha, hora, ahora, tomados) {
  return diasDisponibles(cfg, ahora, tomados).some((d) => d.fecha === fecha && d.horas.some((h) => h.hora === hora && h.libre));
}
__name(citaValida, "citaValida");
__name2(citaValida, "citaValida");
var franjaDe = /* @__PURE__ */ __name2((cita) => !cita ? "" : diaSemana(cita.fecha) === 6 ? "sabado" : aMin(cita.hora) < 13 * 60 ? "manana" : "tarde", "franjaDe");
var VIRTUAL_RW = /* @__PURE__ */ new Set(["virtual", "virtualLlamadas"]);
var VIRTUAL_RO = /* @__PURE__ */ new Set(["config/virtual", "config/jornada"]);
var json3 = /* @__PURE__ */ __name2((o, s = 200, extra = {}) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } }), "json");
var now = /* @__PURE__ */ __name2(() => (/* @__PURE__ */ new Date()).toISOString(), "now");
var certCache = null;
var certAt = 0;
var b64u2 = /* @__PURE__ */ __name2((s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0)), "b64u");
async function verifyAccess(request, env2) {
  const tok = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!tok || !env2.ACCESS_TEAM_DOMAIN || !env2.ACCESS_AUD) return null;
  const [h, p, sig] = tok.split(".");
  if (!h || !p || !sig) return null;
  const head = JSON.parse(new TextDecoder().decode(b64u2(h)));
  const pay = JSON.parse(new TextDecoder().decode(b64u2(p)));
  if (Date.now() - certAt > 36e5 || !certCache) {
    const r = await fetch(`https://${env2.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);
    certCache = (await r.json()).keys;
    certAt = Date.now();
  }
  const jwk = certCache.find((k) => k.kid === head.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u2(sig), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) return null;
  const aud = Array.isArray(pay.aud) ? pay.aud : [pay.aud];
  if (!aud.includes(env2.ACCESS_AUD) || pay.exp * 1e3 < Date.now()) return null;
  return String(pay.email || "").toLowerCase();
}
__name(verifyAccess, "verifyAccess");
__name2(verifyAccess, "verifyAccess");
var SES_DIAS = 14;
var MIN_PASS = 10;
var hex = /* @__PURE__ */ __name2((b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join(""), "hex");
var randHex = /* @__PURE__ */ __name2((n) => hex(crypto.getRandomValues(new Uint8Array(n))), "randHex");
async function hashPass(pass, saltHex) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveBits"]);
  const salt = Uint8Array.from(saltHex.match(/../g), (h) => parseInt(h, 16));
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 1e5 }, key, 256));
}
__name(hashPass, "hashPass");
__name2(hashPass, "hashPass");
var safeEq = /* @__PURE__ */ __name2((x, y) => {
  if (x.length !== y.length) return false;
  let r = 0;
  for (let i = 0; i < x.length; i++) r |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return r === 0;
}, "safeEq");
var cookieOf = /* @__PURE__ */ __name2((req, name) => {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return m ? m[1] : "";
}, "cookieOf");
var setCookie = /* @__PURE__ */ __name2((tok, maxAge) => `ansar_s=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`, "setCookie");
async function sessionEmail(request, env2) {
  const tok = cookieOf(request, "ansar_s");
  if (!/^[0-9a-f]{64}$/.test(tok)) return null;
  const r = await env2.DB.prepare("SELECT email FROM sesiones WHERE token=? AND expira>?").bind(tok, now()).first();
  return r ? r.email : null;
}
__name(sessionEmail, "sessionEmail");
__name2(sessionEmail, "sessionEmail");
async function nuevaSesion(env2, email) {
  const tok = randHex(32), exp = new Date(Date.now() + SES_DIAS * 864e5).toISOString();
  await env2.DB.prepare("INSERT INTO sesiones (token,email,expira,creada) VALUES (?,?,?,?)").bind(tok, email, exp, now()).run();
  return json3({ ok: true }, 200, { "set-cookie": setCookie(tok, SES_DIAS * 86400) });
}
__name(nuevaSesion, "nuevaSesion");
__name2(nuevaSesion, "nuevaSesion");
var INV_HORAS = 48;
var IP_MAX_FALLOS = 20;
var IP_VENTANA_MIN = 15;
var segListo = false;
async function segInit(env2) {
  if (segListo) return;
  for (const s of ["ALTER TABLE usuarios ADD COLUMN invite_hash TEXT", "ALTER TABLE usuarios ADD COLUMN invite_exp TEXT"]) {
    try {
      await env2.DB.prepare(s).run();
    } catch {
    }
  }
  await env2.DB.batch([
    env2.DB.prepare("CREATE TABLE IF NOT EXISTS papelera (n INTEGER PRIMARY KEY AUTOINCREMENT, col TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, borrado_en TEXT NOT NULL, borrado_por TEXT)"),
    env2.DB.prepare("CREATE TABLE IF NOT EXISTS intentos (clave TEXT PRIMARY KEY, n INTEGER NOT NULL, hasta TEXT NOT NULL)")
  ]);
  segListo = true;
}
__name(segInit, "segInit");
__name2(segInit, "segInit");
var tokHash = /* @__PURE__ */ __name2((t) => sha256hex("inv:" + t), "tokHash");
async function nuevaInvitacion(env2, email, origin) {
  await segInit(env2);
  const tok = randHex(24), exp = new Date(Date.now() + INV_HORAS * 36e5).toISOString();
  await env2.DB.prepare("UPDATE usuarios SET invite_hash=?, invite_exp=? WHERE email=?").bind(await tokHash(tok), exp, email).run();
  return { link: `${origin}/?acceso=primer&inv=${tok}&correo=${encodeURIComponent(email)}`, expira: exp };
}
__name(nuevaInvitacion, "nuevaInvitacion");
__name2(nuevaInvitacion, "nuevaInvitacion");
var ipClave = /* @__PURE__ */ __name2(async (request) => "ip:" + (await sha256hex("ip:" + (request.headers.get("CF-Connecting-IP") || ""))).slice(0, 24), "ipClave");
async function ipBloqueada(env2, clave2) {
  await segInit(env2);
  const r = await env2.DB.prepare("SELECT n FROM intentos WHERE clave=? AND hasta>?").bind(clave2, now()).first();
  return !!(r && r.n >= IP_MAX_FALLOS);
}
__name(ipBloqueada, "ipBloqueada");
__name2(ipBloqueada, "ipBloqueada");
async function ipFallo(env2, clave2) {
  const hasta = new Date(Date.now() + IP_VENTANA_MIN * 6e4).toISOString(), t = now();
  await env2.DB.prepare("INSERT INTO intentos (clave,n,hasta) VALUES (?,1,?) ON CONFLICT(clave) DO UPDATE SET n=CASE WHEN intentos.hasta<? THEN 1 ELSE intentos.n+1 END, hasta=CASE WHEN intentos.hasta<? THEN excluded.hasta ELSE intentos.hasta END").bind(clave2, hasta, t, t).run();
  if (Math.random() < 0.05) await env2.DB.prepare("DELETE FROM intentos WHERE hasta<?").bind(t).run();
}
__name(ipFallo, "ipFallo");
__name2(ipFallo, "ipFallo");
async function authRoutes(path, request, env2) {
  if (request.method !== "POST") return null;
  if (path === "logout") {
    const tok = cookieOf(request, "ansar_s");
    if (tok) await env2.DB.prepare("DELETE FROM sesiones WHERE token=?").bind(tok).run();
    return json3({ ok: true }, 200, { "set-cookie": setCookie("x", 0) });
  }
  if (path !== "login" && path !== "primer-acceso") return null;
  let b;
  try {
    b = await request.json();
  } catch {
    return json3({ error: "json_invalido" }, 400);
  }
  const email = String(b.email || "").trim().toLowerCase(), pass = String(b.password || "");
  const ipk = await ipClave(request);
  if (await ipBloqueada(env2, ipk)) return json3({ error: "bloqueado" }, 429);
  const u = await env2.DB.prepare("SELECT email,pass_hash,pass_salt,fallos,bloqueado_hasta,invite_hash,invite_exp FROM usuarios WHERE email=? AND activo=1").bind(email).first();
  const t = now();
  if (path === "primer-acceso") {
    const tok = String(b.token || "");
    const okTok = /^[0-9a-f]{48}$/.test(tok) && u && !u.pass_hash && u.invite_hash && u.invite_exp > t && safeEq(await tokHash(tok), u.invite_hash);
    if (!okTok) {
      await ipFallo(env2, ipk);
      return json3({ error: "no_disponible" }, 400);
    }
    if (pass.length < MIN_PASS) return json3({ error: "clave_corta", min: MIN_PASS }, 400);
    const salt = randHex(16), h2 = await hashPass(pass, salt);
    const r = await env2.DB.prepare("UPDATE usuarios SET pass_hash=?, pass_salt=?, fallos=0, bloqueado_hasta=NULL, invite_hash=NULL, invite_exp=NULL WHERE email=? AND pass_hash IS NULL AND invite_hash=?").bind(h2, salt, email, u.invite_hash).run();
    if (!r.meta.changes) return json3({ error: "no_disponible" }, 400);
    await env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion) VALUES (?,?,?)").bind(t, email, "primer_acceso").run();
    return nuevaSesion(env2, email);
  }
  if (!u || !u.pass_hash) {
    await hashPass(pass || "x", "00".repeat(16));
    await ipFallo(env2, ipk);
    return json3({ error: "credenciales" }, 401);
  }
  if (u.bloqueado_hasta && u.bloqueado_hasta > t) return json3({ error: "bloqueado", hasta: u.bloqueado_hasta }, 429);
  const h = await hashPass(pass, u.pass_salt);
  if (!safeEq(h, u.pass_hash)) {
    await ipFallo(env2, ipk);
    const f = (u.fallos || 0) + 1, lock = f >= 8 ? new Date(Date.now() + 15 * 6e4).toISOString() : null;
    await env2.DB.prepare("UPDATE usuarios SET fallos=?, bloqueado_hasta=? WHERE email=?").bind(lock ? 0 : f, lock, email).run();
    return json3({ error: "credenciales" }, 401);
  }
  await env2.DB.batch([
    env2.DB.prepare("UPDATE usuarios SET fallos=0, bloqueado_hasta=NULL WHERE email=?").bind(email),
    env2.DB.prepare("DELETE FROM sesiones WHERE expira<?").bind(t),
    env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion) VALUES (?,?,?)").bind(t, email, "login")
  ]);
  return nuevaSesion(env2, email);
}
__name(authRoutes, "authRoutes");
__name2(authRoutes, "authRoutes");
var LW_TXT = /* @__PURE__ */ __name2((v, n = 80) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n), "LW_TXT");
async function sha256hex(t) {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
}
__name(sha256hex, "sha256hex");
__name2(sha256hex, "sha256hex");
async function leadConsigna(request, env2, ctx) {
  let b;
  try {
    b = await request.json();
  } catch {
    return json3({ error: "json_invalido" }, 400);
  }
  if (b.web) return json3({ ok: true });
  if (b.acepta !== true) return json3({ error: "falta_consentimiento" }, 400);
  let tel = String(b.tel || "").replace(/\D/g, "");
  if (tel.length === 9) tel = "56" + tel;
  if (tel.length === 8) tel = "569" + tel;
  if (!/^569\d{8}$/.test(tel)) return json3({ error: "telefono_invalido" }, 400);
  const d = {
    nombre: LW_TXT(b.nombre, 60),
    tel,
    comuna: LW_TXT(b.comuna, 40),
    marca: LW_TXT(b.marca, 30),
    modelo: LW_TXT(b.modelo, 40),
    anio: Math.min(2027, Math.max(1980, parseInt(b.anio, 10) || 0)) || null,
    km: Math.min(999999, Math.max(0, parseInt(String(b.km || "").replace(/\D/g, ""), 10) || 0)) || null,
    precioEsperado: Math.min(999e6, Math.max(0, parseInt(String(b.precio || "").replace(/\D/g, ""), 10) || 0)) || null
  };
  for (const [k, ops] of Object.entries(OPC)) d[k] = ops.includes(b[k]) ? b[k] : "";
  if (d.modalidad === "llamada") d.franja = "";
  let cita = null;
  if (b.cita && (d.modalidad === "presencial" || d.modalidad === "virtual")) {
    const f = String(b.cita.fecha || ""), h = String(b.cita.hora || "");
    if (!/^\d{4}-\d\d-\d\d$/.test(f) || !/^\d\d:\d\d$/.test(h)) return json3({ error: "cita_invalida" }, 400);
    const ag = await agendaEstado(env2);
    if (!citaValida(ag.cfg, f, h, ag.ahora, ag.tomados)) return json3({ error: "hora_no_disponible" }, 409);
    cita = { fecha: f, hora: h, duracion: ag.cfg.duracion, tipo: d.modalidad === "virtual" ? "Videollamada" : "Tasaci\xF3n presencial" };
    d.cita = cita;
    d.franja = franjaDe(cita);
  }
  if (!d.nombre || !d.marca || !d.modelo || !d.anio || !d.cuando) return json3({ error: "faltan_datos" }, 400);
  const t = now(), ip = request.headers.get("CF-Connecting-IP") || "", ipHash = (await sha256hex(ip + t.slice(0, 10))).slice(0, 16);
  const hora = new Date(Date.now() - 36e5).toISOString();
  const rl = await env2.DB.prepare("SELECT COUNT(*) AS n FROM docs WHERE col='leadsWeb' AND updated_at>? AND json_extract(data,'$.ipHash')=?").bind(hora, ipHash).first();
  if (rl && rl.n >= 5) return json3({ error: "demasiados_envios" }, 429);
  const src = b.src && typeof b.src === "object" ? b.src : {};
  d.tipoDeclarado = TIPOS[b.tipo] ? b.tipo : "";
  let mk = null;
  try {
    mk = await mercado(env2, d.marca, d.modelo, d.anio, d.tipoDeclarado);
  } catch {
  }
  if (mk) {
    const c = mk.comparable;
    d.vehiculo = { estado: mk.vehiculo.estado, marca: mk.vehiculo.marca, modelo: mk.vehiculo.modelo, tipo: mk.vehiculo.tipo, original: mk.vehiculo.original };
    d.mercado = {
      nivel: c.nivel,
      n: c.n,
      nModelo: mk.modelo.n,
      nCercanos: c.nivel === "modelo" ? mk.modelo.nCercanos : c.n,
      mediana: c.mediana,
      p25: c.p25,
      p75: c.p75,
      kmMediana: c.kmMediana,
      tipo: mk.vehiculo.tipoTxt,
      similares: c.similares,
      totalRegion: mk.region.total,
      desde: mk.region.desde
    };
  }
  d.vistos = Array.isArray(b.vistos) ? b.vistos.filter((x) => typeof x === "string").slice(0, 12).map((x) => LW_TXT(x, 30)) : [];
  const pf = perfilConsigna(d);
  Object.assign(d, puntaje(d), { perfil: { version: pf.version, arquetipo: pf.arquetipo, cliente: pf.cliente, interno: pf.interno } }, {
    fuente: LW_TXT(src.utm_source || (src.fbclid ? "meta" : "directo"), 30),
    campana: LW_TXT(src.utm_campaign, 60),
    anuncio: LW_TXT(src.utm_content, 60),
    consentimiento: { acepta: true, texto: LW_TXT(b.textoConsentimiento, 300), version: LW_TXT(b.versionPolitica, 20), en: t },
    estado: "Nuevo",
    creadoEn: t,
    ipHash
  });
  const id = "lw_" + t.replace(/\D/g, "").slice(0, 14) + "_" + randHex(3);
  await env2.DB.batch([
    env2.DB.prepare("INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES ('leadsWeb',?,?,1,?,?,0)").bind(id, JSON.stringify(d), t, "formulario"),
    env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(t, "formulario", "lead_web", "leadsWeb", id),
    ...cita ? [env2.DB.prepare("INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES ('agenda',?,?,1,?,?,0)").bind(id, JSON.stringify({
      ...cita,
      leadId: id,
      nombre: d.nombre,
      tel: d.tel,
      auto: [d.marca, d.modelo, d.anio].filter(Boolean).join(" "),
      etiqueta: d.etiqueta,
      perfil: d.perfil && d.perfil.interno ? d.perfil.interno.nombre : "",
      origen: "Formulario web",
      estado: "Por confirmar",
      creadoEn: t
    }), t, "formulario")] : []
  ]);
  const aviso = notificar(env2, "presencial", { title: "\u{1F697} Lead nuevo de consignaci\xF3n", body: `${d.nombre} \xB7 ${[d.marca, d.modelo, d.anio].filter(Boolean).join(" ")}${cita ? ` \xB7 ${cita.tipo} ${cita.fecha.slice(8)}/${cita.fecha.slice(5, 7)} ${cita.hora}` : ""} \xB7 ll\xE1malo ya`, url: "/?v=formulario", tag: "lw-" + id });
  if (ctx && ctx.waitUntil) ctx.waitUntil(aviso);
  else await aviso;
  return json3({ ok: true });
}
__name(leadConsigna, "leadConsigna");
__name2(leadConsigna, "leadConsigna");
var pct = /* @__PURE__ */ __name2((arr, q) => {
  if (!arr.length) return null;
  const a = [...arr].sort((x, y) => x - y), i = (a.length - 1) * q, lo = Math.floor(i);
  return Math.round(a[lo] + (a[Math.ceil(i)] - a[lo]) * (i - lo));
}, "pct");
var TIPO_RADAR = { "SUV": "suv", "Pickup": "pickup", "Sed\xE1n": "sedan", "Hatchback": "hatch", "Furg\xF3n / Van": "van", "Minivan": "minivan" };
var statsDe = /* @__PURE__ */ __name2((lista) => {
  const precios = lista.map((x) => Number(x.precio)), kms = lista.map((x) => Number(x.km)).filter((k) => k > 0);
  return {
    n: lista.length,
    mediana: lista.length >= 3 ? pct(precios, 0.5) : null,
    p25: lista.length >= 4 ? pct(precios, 0.25) : null,
    p75: lista.length >= 4 ? pct(precios, 0.75) : null,
    kmMediana: kms.length >= 3 ? pct(kms, 0.5) : null
  };
}, "statsDe");
async function mercado(env2, marca, modelo, anio, tipoCliente) {
  const r = await env2.DB.prepare("SELECT id, data FROM docs WHERE col IN ('radar','virtual') AND deleted=0").all();
  const vistos = /* @__PURE__ */ new Map();
  for (const row of r.results || []) {
    if (vistos.has(row.id)) continue;
    try {
      vistos.set(row.id, JSON.parse(row.data));
    } catch {
    }
  }
  const todos = [...vistos.values()].filter((x) => x && Number(x.precio) > 0).map((x) => {
    const rc = reconocer(x.marca, x.modelo);
    return { ...x, _marca: rc.marca, _modelo: rc.modelo, _tipo: rc.tipo || TIPO_RADAR[x.perfil] || null };
  });
  const desde = todos.reduce((m, x) => x.primerRadar && (!m || x.primerRadar < m) ? x.primerRadar : m, null);
  const portales = new Set(todos.map((x) => x.src).filter(Boolean)).size;
  const vh = reconocer(marca, modelo), an = parseInt(anio, 10) || 0;
  const tipo = vh.tipo || (TIPOS[tipoCliente] ? tipoCliente : null);
  const cerca = /* @__PURE__ */ __name2((lista, k) => an ? lista.filter((x) => Math.abs((parseInt(x.anio, 10) || 0) - an) <= k) : lista, "cerca");
  const deMarca = vh.marca ? todos.filter((x) => x._marca === vh.marca) : [];
  const deModelo = vh.modelo ? deMarca.filter((x) => x._modelo === vh.modelo) : [];
  const modCerca = cerca(deModelo, 1);
  const deTipo = tipo ? todos.filter((x) => x._tipo === tipo) : [], tipoCerca = cerca(deTipo, 2);
  let nivel, base;
  if (deModelo.length >= 2) {
    nivel = "modelo";
    base = modCerca.length >= 3 ? modCerca : deModelo;
  } else if (tipoCerca.length >= 3) {
    nivel = "tipo";
    base = tipoCerca;
  } else if (deTipo.length >= 3) {
    nivel = "tipo";
    base = deTipo;
  } else {
    nivel = "region";
    base = an ? cerca(todos, 2) : todos;
    if (base.length < 3) base = todos;
  }
  const cuenta = /* @__PURE__ */ new Map();
  base.forEach((x) => {
    if (x._marca && x._modelo) {
      const k = x._marca + " " + x._modelo;
      cuenta.set(k, (cuenta.get(k) || 0) + 1);
    }
  });
  const similares = [...cuenta.entries()].sort((a, b) => b[1] - a[1]).filter(([k]) => k !== [vh.marca, vh.modelo].join(" ")).slice(0, 3).map(([k, n]) => ({ auto: k, n }));
  const st = statsDe(base);
  return {
    region: { total: todos.length, desde, portales },
    vehiculo: { ...vh, tipo, tipoTxt: tipo ? TIPOS[tipo] : null, original: [marca, modelo].filter(Boolean).join(" ") },
    marca: { n: deMarca.length },
    modelo: { n: deModelo.length, nCercanos: modCerca.length, base: modCerca.length >= 3 && an ? "anio\xB11" : "modelo", ...nivel === "modelo" ? st : { mediana: null } },
    comparable: { nivel, aniosCerca: base !== deTipo && base !== deModelo && base !== todos && !!an, ...st, similares }
  };
}
__name(mercado, "mercado");
__name2(mercado, "mercado");
async function mercadoPublico(request, env2) {
  const u = new URL(request.url), q = /* @__PURE__ */ __name2((k) => (u.searchParams.get(k) || "").slice(0, 40), "q");
  const m = await mercado(env2, q("marca"), q("modelo"), q("anio"), q("tipo"));
  return json3(m, 200, { "cache-control": "public, max-age=600" });
}
__name(mercadoPublico, "mercadoPublico");
__name2(mercadoPublico, "mercadoPublico");
var AG_ACTIVA = "json_extract(data,'$.estado') NOT IN ('Cancelada','Reagendada')";
async function agendaEstado(env2) {
  const cfgRow = await env2.DB.prepare("SELECT data FROM docs WHERE col='config' AND id='agenda' AND deleted=0").first();
  let cfg = null;
  try {
    cfg = cfgRow ? JSON.parse(cfgRow.data) : null;
  } catch {
  }
  cfg = normHorario(cfg);
  const ahora = ahoraChile(), hoy = ahora.slice(0, 10);
  const rs = await env2.DB.prepare(`SELECT json_extract(data,'$.fecha') f, json_extract(data,'$.hora') h, COUNT(*) n FROM docs WHERE col='agenda' AND deleted=0 AND json_extract(data,'$.fecha')>=? AND ${AG_ACTIVA} GROUP BY f,h`).bind(hoy).all();
  const tomados = {};
  for (const r of rs.results || []) tomados[r.f + " " + r.h] = r.n;
  return { cfg, ahora, tomados };
}
__name(agendaEstado, "agendaEstado");
__name2(agendaEstado, "agendaEstado");
async function agendaPublica(env2) {
  const { cfg, ahora, tomados } = await agendaEstado(env2);
  return json3({ ahora, duracion: cfg.duracion, dias: diasDisponibles(cfg, ahora, tomados) });
}
__name(agendaPublica, "agendaPublica");
__name2(agendaPublica, "agendaPublica");
var pushListo = false;
async function pushInit(env2) {
  if (pushListo) return;
  await env2.DB.batch([
    env2.DB.prepare("CREATE TABLE IF NOT EXISTS push_cfg (k TEXT PRIMARY KEY, v TEXT NOT NULL)"),
    env2.DB.prepare("CREATE TABLE IF NOT EXISTS push_subs (endpoint TEXT PRIMARY KEY, email TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, ua TEXT, creada TEXT NOT NULL, ultima_ok TEXT, fallos INTEGER NOT NULL DEFAULT 0)"),
    env2.DB.prepare("CREATE INDEX IF NOT EXISTS idx_push_subs_email ON push_subs(email)"),
    env2.DB.prepare("CREATE TABLE IF NOT EXISTS push_log (clave TEXT PRIMARY KEY, cuando TEXT NOT NULL)")
  ]);
  pushListo = true;
}
__name(pushInit, "pushInit");
__name2(pushInit, "pushInit");
var u8 = /* @__PURE__ */ __name2((a) => a instanceof Uint8Array ? a : new Uint8Array(a), "u8");
var b64uEnc = /* @__PURE__ */ __name2((b) => btoa(String.fromCharCode(...u8(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "b64uEnc");
var concat = /* @__PURE__ */ __name2((...xs) => {
  const n = xs.reduce((t, x) => t + x.length, 0), o = new Uint8Array(n);
  let i = 0;
  for (const x of xs) {
    o.set(x, i);
    i += x.length;
  }
  return o;
}, "concat");
async function pushCfg(env2, k) {
  const r = await env2.DB.prepare("SELECT v FROM push_cfg WHERE k=?").bind(k).first();
  return r ? r.v : null;
}
__name(pushCfg, "pushCfg");
__name2(pushCfg, "pushCfg");
async function vapid(env2) {
  await pushInit(env2);
  let pub = await pushCfg(env2, "vapid_pub"), prv = await pushCfg(env2, "vapid_prv");
  if (!pub || !prv) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    pub = b64uEnc(await crypto.subtle.exportKey("raw", kp.publicKey));
    prv = JSON.stringify(await crypto.subtle.exportKey("jwk", kp.privateKey));
    await env2.DB.batch([
      env2.DB.prepare("INSERT OR IGNORE INTO push_cfg (k,v) VALUES ('vapid_pub',?)").bind(pub),
      env2.DB.prepare("INSERT OR IGNORE INTO push_cfg (k,v) VALUES ('vapid_prv',?)").bind(prv),
      env2.DB.prepare("INSERT OR IGNORE INTO push_cfg (k,v) VALUES ('cron_token',?)").bind(randHex(24))
    ]);
    pub = await pushCfg(env2, "vapid_pub");
    prv = await pushCfg(env2, "vapid_prv");
  }
  return { pub, key: await crypto.subtle.importKey("jwk", JSON.parse(prv), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]) };
}
__name(vapid, "vapid");
__name2(vapid, "vapid");
async function vapidJwt(v, endpoint) {
  const enc = /* @__PURE__ */ __name2((o) => b64uEnc(new TextEncoder().encode(JSON.stringify(o))), "enc");
  const aud = new URL(endpoint).origin, body = enc({ typ: "JWT", alg: "ES256" }) + "." + enc({ aud, exp: Math.floor(Date.now() / 1e3) + 12 * 3600, sub: "mailto:ecosistemapulsomotor@gmail.com" });
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, v.key, new TextEncoder().encode(body));
  return body + "." + b64uEnc(sig);
}
__name(vapidJwt, "vapidJwt");
__name2(vapidJwt, "vapidJwt");
async function hkdf(salt, ikm, info3, bits) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return u8(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info: info3 }, k, bits));
}
__name(hkdf, "hkdf");
__name2(hkdf, "hkdf");
async function cifrar(sub, texto) {
  const uaPub = b64u2(sub.p256dh), authSec = b64u2(sub.auth), te = new TextEncoder();
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = u8(await crypto.subtle.exportKey("raw", eph.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = u8(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(authSec, shared, concat(te.encode("WebPush: info\0"), uaPub, asPub), 256);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 128);
  const nonce = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 96);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = u8(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, concat(te.encode(texto), new Uint8Array([2]))));
  return concat(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([asPub.length]), asPub, ct);
}
__name(cifrar, "cifrar");
__name2(cifrar, "cifrar");
async function enviarA(env2, v, sub, msg) {
  try {
    const r = await fetch(sub.endpoint, { method: "POST", body: await cifrar(sub, JSON.stringify(msg)), headers: {
      "Authorization": `vapid t=${await vapidJwt(v, sub.endpoint)}, k=${v.pub}`,
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      "TTL": "86400",
      "Urgency": msg.urgente === false ? "normal" : "high"
    } });
    if (r.status === 404 || r.status === 410) {
      await env2.DB.prepare("DELETE FROM push_subs WHERE endpoint=?").bind(sub.endpoint).run();
      return false;
    }
    if (r.ok) {
      await env2.DB.prepare("UPDATE push_subs SET ultima_ok=?, fallos=0 WHERE endpoint=?").bind(now(), sub.endpoint).run();
      return true;
    }
    await env2.DB.prepare("UPDATE push_subs SET fallos=fallos+1 WHERE endpoint=?").bind(sub.endpoint).run();
    return false;
  } catch {
    return false;
  }
}
__name(enviarA, "enviarA");
__name2(enviarA, "enviarA");
async function notificar(env2, para, msg, excepto) {
  try {
    const v = await vapid(env2);
    let rs;
    if (para === "equipo" || para === "presencial") {
      const roles = para === "equipo" ? "('admin','equipo','virtual')" : "('admin','equipo')";
      rs = await env2.DB.prepare(`SELECT s.* FROM push_subs s JOIN usuarios u ON u.email=s.email WHERE u.activo=1 AND u.rol IN ${roles}`).all();
    } else {
      const lista = (Array.isArray(para) ? para : [para]).map((x) => String(x).toLowerCase()).filter(Boolean);
      if (!lista.length) return 0;
      rs = await env2.DB.prepare(`SELECT s.* FROM push_subs s JOIN usuarios u ON u.email=s.email WHERE u.activo=1 AND s.email IN (${lista.map(() => "?").join(",")})`).bind(...lista).all();
    }
    const subs = (rs.results || []).filter((s) => !excepto || s.email !== String(excepto).toLowerCase());
    const ok = await Promise.all(subs.map((s) => enviarA(env2, v, s, msg)));
    return ok.filter(Boolean).length;
  } catch {
    return 0;
  }
}
__name(notificar, "notificar");
__name2(notificar, "notificar");
async function unaVez(env2, clave2) {
  const r = await env2.DB.prepare("INSERT OR IGNORE INTO push_log (clave,cuando) VALUES (?,?)").bind(clave2, now()).run();
  return !!(r.meta && r.meta.changes);
}
__name(unaVez, "unaVez");
__name2(unaVez, "unaVez");
var chileAhora = /* @__PURE__ */ __name2(() => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(/* @__PURE__ */ new Date()).map((x) => [x.type, x.value]));
  return { dia: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour === "24" ? "00" : p.hour}:${p.minute}` };
}, "chileAhora");
var minDe = /* @__PURE__ */ __name2((hm) => {
  const [h, m] = String(hm || "").split(":").map(Number);
  return h * 60 + m;
}, "minDe");
var autoTxt = /* @__PURE__ */ __name2((d) => [d.marca, d.modelo, d.anio].filter(Boolean).join(" "), "autoTxt");
var ultimoBarrido = 0;
async function barrido(env2, forzar) {
  if (!forzar && Date.now() - ultimoBarrido < 12e4) return { saltado: true };
  ultimoBarrido = Date.now();
  await pushInit(env2);
  const { dia, hm } = chileAhora(), ahoraMin = minDe(hm), hecho = [];
  const citas = await env2.DB.prepare(`SELECT id, data FROM docs WHERE col='agenda' AND deleted=0 AND json_extract(data,'$.fecha')=? AND ${AG_ACTIVA}`).bind(dia).all();
  for (const r of citas.results || []) {
    let c;
    try {
      c = JSON.parse(r.data);
    } catch {
      continue;
    }
    const falta = minDe(c.hora) - ahoraMin;
    if (falta > 0 && falta <= 60 && await unaVez(env2, "cita1h:" + r.id + ":" + c.fecha + c.hora)) {
      await notificar(env2, "presencial", { title: `\u23F0 ${c.tipo || "Tasaci\xF3n"} en ${falta} min`, body: `${c.hora} \xB7 ${c.nombre || "Cliente"} \xB7 ${c.auto || ""}`.trim(), url: "/?v=agenda", tag: "cita-" + r.id });
      hecho.push("cita " + r.id);
    }
  }
  const lw = await env2.DB.prepare("SELECT id, data FROM docs WHERE col='leadsWeb' AND deleted=0 AND updated_at>? AND json_extract(data,'$.contactadoEn') IS NULL").bind(new Date(Date.now() - 864e5).toISOString()).all();
  for (const r of lw.results || []) {
    let d;
    try {
      d = JSON.parse(r.data);
    } catch {
      continue;
    }
    const min = (Date.now() - Date.parse(d.creadoEn || 0)) / 6e4;
    if (d.estado && d.estado !== "Nuevo") continue;
    if (min >= 15 && min < 24 * 60 && await unaVez(env2, "lw15:" + r.id)) {
      await notificar(env2, "presencial", { title: "\u26A0\uFE0F Lead sin contactar hace " + Math.round(min) + " min", body: `${d.nombre || "Cliente"} \xB7 ${autoTxt(d)} \xB7 ll\xE1malo ahora`, url: "/?v=formulario", tag: "lw-" + r.id });
      hecho.push("lead " + r.id);
    }
  }
  const dow = (/* @__PURE__ */ new Date(dia + "T12:00:00Z")).getUTCDay();
  if (dow !== 0 && ahoraMin >= minDe("08:30") && ahoraMin < minDe("13:00")) {
    const n = await env2.DB.prepare("SELECT COUNT(*) AS n FROM docs WHERE col IN ('radar','virtual') AND deleted=0 AND json_extract(data,'$.nivel') IS NULL AND COALESCE(json_extract(data,'$.noContactar'),0)=0 AND CAST(json_extract(data,'$.puntaje') AS REAL)>=75 AND json_extract(data,'$.asignado') IS NULL").first();
    if (n && n.n > 0 && await unaVez(env2, "dia830:" + dia)) {
      await notificar(env2, "equipo", { title: `\u2600\uFE0F ${n.n} aviso${n.n === 1 ? "" : "s"} para contactar hoy`, body: "Entra al Radar y toma los tuyos antes de que se enfr\xEDen.", url: "/?v=radar", tag: "dia-" + dia });
      hecho.push("manana");
    }
  }
  const tom = await env2.DB.prepare("SELECT d.id, d.data, u.email FROM docs d JOIN usuarios u ON u.nombre=json_extract(d.data,'$.asignado') AND u.activo=1 WHERE d.col IN ('radar','virtual') AND d.deleted=0 AND json_extract(d.data,'$.nivel') IS NULL AND json_extract(d.data,'$.asignadoEn')<?").bind(new Date(Date.now() - 4 * 36e5).toISOString()).all();
  for (const r of tom.results || []) {
    let d;
    try {
      d = JSON.parse(r.data);
    } catch {
      continue;
    }
    if (Date.now() - Date.parse(d.asignadoEn) > 24 * 36e5) continue;
    if (await unaVez(env2, "tom4h:" + r.id + ":" + d.asignadoEn)) {
      await notificar(env2, r.email, { title: "\u23F3 Aviso tomado sin gesti\xF3n", body: `${autoTxt(d)} lleva 4 h tomado. Ll\xE1malo o su\xE9ltalo para que otro lo trabaje.`, url: "/?v=radar", tag: "tom-" + r.id });
      hecho.push("tomado " + r.id);
    }
  }
  if (Math.random() < 0.05) await env2.DB.prepare("DELETE FROM push_log WHERE cuando<?").bind(new Date(Date.now() - 30 * 864e5).toISOString()).run();
  return { ok: true, dia, hm, hecho };
}
__name(barrido, "barrido");
__name2(barrido, "barrido");
var fotosListo = false;
async function fotosInit(env2) {
  if (fotosListo) return;
  await env2.DB.batch([
    env2.DB.prepare("CREATE TABLE IF NOT EXISTS fotos (id TEXT PRIMARY KEY, auto_id TEXT NOT NULL, orden INTEGER NOT NULL DEFAULT 0, toma TEXT, portada INTEGER NOT NULL DEFAULT 0, mime TEXT NOT NULL, bytes INTEGER NOT NULL, w INTEGER, h INTEGER, data BLOB, en_r2 INTEGER NOT NULL DEFAULT 0, creada TEXT NOT NULL, por TEXT)"),
    env2.DB.prepare("CREATE INDEX IF NOT EXISTS idx_fotos_auto ON fotos(auto_id, orden)")
  ]);
  fotosListo = true;
}
__name(fotosInit, "fotosInit");
__name2(fotosInit, "fotosInit");
var FOTO_MAX = 19e5;
var tipoImg = /* @__PURE__ */ __name2((b) => b[0] === 255 && b[1] === 216 ? "image/jpeg" : b[0] === 137 && b[1] === 80 ? "image/png" : b[8] === 87 && b[9] === 69 && b[10] === 66 && b[11] === 80 ? "image/webp" : null, "tipoImg");
var fotoMeta = /* @__PURE__ */ __name2((r) => ({ id: r.id, auto: r.auto_id, orden: r.orden, toma: r.toma || "", portada: !!r.portada, bytes: r.bytes, w: r.w, h: r.h, creada: r.creada, por: r.por }), "fotoMeta");
async function fotosRoutes(path, request, env2, u, url) {
  if (u.rol !== "admin" && u.rol !== "equipo") return json3({ error: "sin_permiso" }, 403);
  await fotosInit(env2);
  const sel = "SELECT id,auto_id,orden,toma,portada,mime,bytes,w,h,creada,por FROM fotos";
  if (path === "fotos/resumen" && request.method === "GET") {
    const rs = await env2.DB.prepare("SELECT auto_id, COUNT(*) AS n, MAX(CASE WHEN portada=1 THEN id END) AS portada, MIN(CASE WHEN orden=0 THEN id END) AS primera FROM fotos GROUP BY auto_id").all();
    return json3({ autos: Object.fromEntries((rs.results || []).map((r) => [r.auto_id, { n: r.n, portada: r.portada || r.primera }])), r2: !!env2.FOTOS });
  }
  if (path === "fotos" && request.method === "GET") {
    const a = url.searchParams.get("auto") || "";
    if (!validName(a)) return json3({ error: "ruta_invalida" }, 400);
    const rs = await env2.DB.prepare(sel + " WHERE auto_id=? ORDER BY orden, creada").bind(a).all();
    return json3({ fotos: (rs.results || []).map(fotoMeta) });
  }
  if (path === "fotos/subir" && request.method === "POST") {
    const a = url.searchParams.get("auto") || "", toma = String(url.searchParams.get("toma") || "").slice(0, 40);
    if (!validName(a)) return json3({ error: "ruta_invalida" }, 400);
    const buf = await request.arrayBuffer(), b = new Uint8Array(buf);
    if (!b.length || b.length > FOTO_MAX) return json3({ error: "muy_grande" }, 413);
    const mime = tipoImg(b);
    if (!mime) return json3({ error: "no_es_imagen" }, 400);
    const cnt = await env2.DB.prepare("SELECT COUNT(*) AS n FROM fotos WHERE auto_id=?").bind(a).first();
    if (cnt && cnt.n >= 60) return json3({ error: "limite_fotos" }, 400);
    const id = "f_" + Date.now().toString(36) + randHex(4), t = now();
    const w = Math.min(2e4, parseInt(url.searchParams.get("w"), 10) || 0) || null, h = Math.min(2e4, parseInt(url.searchParams.get("h"), 10) || 0) || null;
    const enR2 = !!env2.FOTOS;
    if (enR2) await env2.FOTOS.put("fotos/" + a + "/" + id, buf, { httpMetadata: { contentType: mime } });
    const ins = await env2.DB.prepare("INSERT INTO fotos (id,auto_id,orden,toma,portada,mime,bytes,w,h,data,en_r2,creada,por) VALUES (?1,?2,(SELECT COALESCE(MAX(orden),-1)+1 FROM fotos WHERE auto_id=?2),?3,CASE WHEN EXISTS(SELECT 1 FROM fotos WHERE auto_id=?2) THEN 0 ELSE 1 END,?4,?5,?6,?7,?8,?9,?10,?11) RETURNING orden, portada").bind(id, a, toma, mime, b.length, w, h, enR2 ? null : buf, enR2 ? 1 : 0, t, u.email).first();
    return json3({ ok: true, foto: fotoMeta({ id, auto_id: a, orden: ins ? ins.orden : 0, toma, portada: ins ? ins.portada : 0, bytes: b.length, w, h, creada: t, por: u.email }) });
  }
  if (path === "fotos/orden" && request.method === "POST") {
    let bd;
    try {
      bd = await request.json();
    } catch {
      return json3({ error: "json_invalido" }, 400);
    }
    const a = String(bd.auto || ""), ids = Array.isArray(bd.orden) ? bd.orden.filter(validName).slice(0, 80) : [];
    if (!validName(a)) return json3({ error: "ruta_invalida" }, 400);
    const st = ids.map((id, i) => env2.DB.prepare("UPDATE fotos SET orden=? WHERE id=? AND auto_id=?").bind(i, id, a));
    if (bd.portada && validName(bd.portada)) st.push(env2.DB.prepare("UPDATE fotos SET portada=CASE WHEN id=? THEN 1 ELSE 0 END WHERE auto_id=?").bind(bd.portada, a));
    if (st.length) await env2.DB.batch(st);
    return json3({ ok: true });
  }
  if (path === "fotos/toma" && request.method === "POST") {
    let bd;
    try {
      bd = await request.json();
    } catch {
      return json3({ error: "json_invalido" }, 400);
    }
    if (!validName(bd.id)) return json3({ error: "ruta_invalida" }, 400);
    await env2.DB.prepare("UPDATE fotos SET toma=? WHERE id=?").bind(String(bd.toma || "").slice(0, 40), bd.id).run();
    return json3({ ok: true });
  }
  const m = path.match(/^fotos\/(img|borrar)\/([A-Za-z0-9_]{4,60})$/);
  if (m && m[1] === "img" && request.method === "GET") {
    const r = await env2.DB.prepare("SELECT auto_id,mime,data,en_r2 FROM fotos WHERE id=?").bind(m[2]).first();
    if (!r) return json3({ error: "no_encontrado" }, 404);
    let body = null;
    if (r.en_r2 && env2.FOTOS) {
      const o = await env2.FOTOS.get("fotos/" + r.auto_id + "/" + m[2]);
      body = o ? o.body : null;
    } else if (r.data) body = r.data instanceof ArrayBuffer ? r.data : new Uint8Array(r.data);
    if (!body) return json3({ error: "no_encontrado" }, 404);
    return new Response(body, { headers: { "content-type": r.mime, "cache-control": "private, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
  }
  if (m && m[1] === "borrar" && request.method === "POST") {
    const r = await env2.DB.prepare("SELECT auto_id,portada,en_r2 FROM fotos WHERE id=?").bind(m[2]).first();
    if (!r) return json3({ ok: true });
    if (r.en_r2 && env2.FOTOS) await env2.FOTOS.delete("fotos/" + r.auto_id + "/" + m[2]);
    await env2.DB.batch([
      env2.DB.prepare("DELETE FROM fotos WHERE id=?").bind(m[2]),
      env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(now(), u.email, "foto_borrada", "fotos", m[2])
    ]);
    if (r.portada) await env2.DB.prepare("UPDATE fotos SET portada=1 WHERE id=(SELECT id FROM fotos WHERE auto_id=? ORDER BY orden LIMIT 1)").bind(r.auto_id).run();
    return json3({ ok: true });
  }
  return json3({ error: "no_encontrado" }, 404);
}
__name(fotosRoutes, "fotosRoutes");
__name2(fotosRoutes, "fotosRoutes");
function canRead(rol, col, id) {
  if (rol === "admin" || rol === "equipo") return true;
  return VIRTUAL_RW.has(col) || VIRTUAL_RO.has(`${col}/${id}`);
}
__name(canRead, "canRead");
__name2(canRead, "canRead");
function canWrite(rol, col) {
  if (rol === "admin") return true;
  if (rol === "equipo") return col !== "config";
  return VIRTUAL_RW.has(col);
}
__name(canWrite, "canWrite");
__name2(canWrite, "canWrite");
var validName = /* @__PURE__ */ __name2((s) => typeof s === "string" && /^[A-Za-z0-9_\-.:@+~]{1,200}$/.test(s), "validName");
async function onRequest(ctx) {
  const { request, env: env2, params } = ctx;
  if ((params.path || []).join("/") === "lead-consigna" && request.method === "POST") return leadConsigna(request, env2, ctx);
  if ((params.path || []).join("/") === "push/barrido") {
    await pushInit(env2);
    const tk = await pushCfg(env2, "cron_token");
    if (!tk || !safeEq(String(new URL(request.url).searchParams.get("k") || ""), tk)) return json3({ error: "sin_permiso" }, 403);
    return json3(await barrido(env2, true));
  }
  if ((params.path || []).join("/") === "mercado" && request.method === "GET") return mercadoPublico(request, env2);
  if ((params.path || []).join("/") === "radar/ingesta") return ingestaRadar(request, env2);
  if ((params.path || []).join("/") === "tasador/indice") return recibirIndice(request, env2, verificarGitHub);
  if ((params.path || []).join("/") === "informe" && request.method === "GET") return informePublico(request, env2);
  if ((params.path || []).join("/") === "agenda-libre" && request.method === "GET") return agendaPublica(env2);
  const ar = await authRoutes((params.path || []).join("/"), request, env2);
  if (ar) return ar;
  const email = await sessionEmail(request, env2) || await verifyAccess(request, env2);
  if (!email) return json3({ error: "no_autenticado" }, 401);
  const u = await env2.DB.prepare("SELECT email,nombre,rol FROM usuarios WHERE email=? AND activo=1").bind(email).first();
  if (!u) return json3({ error: "sin_acceso", email }, 403);
  const path = (params.path || []).join("/");
  const url = new URL(request.url);
  const verEquipo = /* @__PURE__ */ __name2(async () => {
    if (u.rol === "admin") return true;
    try {
      const r = await env2.DB.prepare("SELECT json_extract(data,'$.verEquipo') AS v FROM docs WHERE col='config' AND id='jornada' AND deleted=0").first();
      return !!(r && r.v && JSON.parse(r.v).map((x) => String(x).toLowerCase()).includes(u.email.toLowerCase()));
    } catch {
      return false;
    }
  }, "verEquipo");
  if (path === "me") return json3({ email: u.email, nombre: u.nombre, rol: u.rol, verEquipo: await verEquipo() });
  if (path === "fotos" || path.startsWith("fotos/")) return fotosRoutes(path, request, env2, u, url);
  if (path.startsWith("tasador/")) {
    if (u.rol !== "admin" && u.rol !== "equipo") return json3({ error: "sin_permiso" }, 403);
    return rutasTasador(path, request, env2, u, url);
  }
  if (path.startsWith("push/")) {
    const v = await vapid(env2);
    if (path === "push/key") return json3({ key: v.pub });
    if (path === "push/subscribe" && request.method === "POST") {
      let b;
      try {
        b = await request.json();
      } catch {
        return json3({ error: "json_invalido" }, 400);
      }
      const ep = String(b.endpoint || ""), k = b.keys || {};
      if (!/^https:\/\/[^\s]{10,900}$/.test(ep) || !/^[A-Za-z0-9_-]{80,100}$/.test(k.p256dh || "") || !/^[A-Za-z0-9_-]{16,30}$/.test(k.auth || "")) return json3({ error: "suscripcion_invalida" }, 400);
      await env2.DB.prepare("INSERT INTO push_subs (endpoint,email,p256dh,auth,ua,creada) VALUES (?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET email=excluded.email, p256dh=excluded.p256dh, auth=excluded.auth, ua=excluded.ua, fallos=0").bind(ep, u.email, k.p256dh, k.auth, String(request.headers.get("user-agent") || "").slice(0, 160), now()).run();
      return json3({ ok: true });
    }
    if (path === "push/unsubscribe" && request.method === "POST") {
      let b = {};
      try {
        b = await request.json();
      } catch {
      }
      await env2.DB.prepare("DELETE FROM push_subs WHERE endpoint=? AND email=?").bind(String(b.endpoint || ""), u.email).run();
      return json3({ ok: true });
    }
    if (path === "push/test" && request.method === "POST") {
      const n = await notificar(env2, u.email, { title: "\u2705 Notificaciones activas", body: `Hola ${String(u.nombre || "").split(" ")[0]}, as\xED te avisaremos de leads, citas y avisos para contactar.`, url: "/" });
      return json3({ ok: true, enviados: n });
    }
    if (path === "push/estado" && request.method === "GET") {
      const mio = await env2.DB.prepare("SELECT COUNT(*) AS n FROM push_subs WHERE email=?").bind(u.email).first();
      if (u.rol !== "admin") return json3({ mios: mio ? mio.n : 0 });
      const rs = await env2.DB.prepare("SELECT u.nombre, u.email, COUNT(s.endpoint) AS n FROM usuarios u LEFT JOIN push_subs s ON s.email=u.email WHERE u.activo=1 GROUP BY u.email ORDER BY u.nombre").all();
      return json3({ mios: mio ? mio.n : 0, equipo: rs.results || [], cron: url.origin + "/api/push/barrido?k=" + await pushCfg(env2, "cron_token") });
    }
    return json3({ error: "no_encontrado" }, 404);
  }
  if (path === "latido" && request.method === "POST") {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(/* @__PURE__ */ new Date()).map((x) => [x.type, x.value]));
    let pag = "", est = "activo";
    try {
      const b = await request.json();
      pag = String(b.pagina || "").slice(0, 20);
      if (["activo", "gestion", "presente"].includes(b.estado)) est = b.estado;
    } catch {
    }
    await env2.DB.prepare("INSERT INTO actividad (email,dia,minuto,pagina,estado) VALUES (?,?,?,?,?) ON CONFLICT(email,dia,minuto) DO UPDATE SET estado = CASE WHEN (CASE excluded.estado WHEN 'gestion' THEN 3 WHEN 'activo' THEN 2 ELSE 1 END) > (CASE coalesce(actividad.estado,'activo') WHEN 'gestion' THEN 3 WHEN 'activo' THEN 2 ELSE 1 END) THEN excluded.estado ELSE coalesce(actividad.estado,'activo') END").bind(u.email, `${p.year}-${p.month}-${p.day}`, `${p.hour === "24" ? "00" : p.hour}:${p.minute}`, pag, est).run();
    ctx.waitUntil(barrido(env2).catch(() => {
    }));
    return json3({ ok: true });
  }
  if (path === "reloj" && request.method === "GET") {
    const okD = /* @__PURE__ */ __name2((d) => /^\d{4}-\d{2}-\d{2}$/.test(d || ""), "okD");
    const desde = okD(url.searchParams.get("desde")) ? url.searchParams.get("desde") : "2000-01-01";
    const hasta = okD(url.searchParams.get("hasta")) ? url.searchParams.get("hasta") : "2999-12-31";
    const pedido = (url.searchParams.get("email") || "").toLowerCase();
    const puede = await verEquipo();
    if (pedido === "equipo") {
      if (!puede) return json3({ error: "sin_permiso" }, 403);
      const rs2 = await env2.DB.prepare("SELECT a.email, u.nombre, a.dia, a.minuto, coalesce(a.estado,'activo') AS e, a.pagina AS p FROM actividad a LEFT JOIN usuarios u ON u.email=a.email WHERE a.dia BETWEEN ? AND ? ORDER BY a.email, a.dia, a.minuto").bind(desde, hasta).all();
      return json3({ filas: rs2.results });
    }
    const email2 = puede && pedido ? pedido : u.email;
    const rs = await env2.DB.prepare("SELECT a.email, u.nombre, a.dia, a.minuto, coalesce(a.estado,'activo') AS e, a.pagina AS p FROM actividad a LEFT JOIN usuarios u ON u.email=a.email WHERE a.email=? AND a.dia BETWEEN ? AND ? ORDER BY a.dia, a.minuto").bind(email2, desde, hasta).all();
    return json3({ email: email2, filas: rs.results });
  }
  if (path === "actividad" && request.method === "GET") {
    if (u.rol !== "admin") return json3({ error: "sin_permiso" }, 403);
    const desde = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("desde") || "") ? url.searchParams.get("desde") : "2000-01-01";
    const rs = await env2.DB.prepare("SELECT a.email, u.nombre, a.dia, COUNT(*) AS minutos, MIN(a.minuto) AS desde, MAX(a.minuto) AS hasta FROM actividad a LEFT JOIN usuarios u ON u.email=a.email WHERE a.dia>=? GROUP BY a.email, a.dia ORDER BY a.dia").bind(desde).all();
    return json3({ filas: rs.results });
  }
  if (path === "usuarios" || path === "usuarios/reset" || path === "usuarios/invitar") {
    if (u.rol !== "admin") return json3({ error: "sin_permiso" }, 403);
    await segInit(env2);
    if (request.method === "GET" && path === "usuarios") {
      const rs = await env2.DB.prepare("SELECT email,nombre,rol,activo,(pass_hash IS NOT NULL) AS tiene_clave, (invite_exp IS NOT NULL AND invite_exp>?) AS invitado FROM usuarios ORDER BY rol,email").bind(now()).all();
      return json3({ usuarios: rs.results });
    }
    if (request.method === "POST" && path === "usuarios/invitar") {
      let b;
      try {
        b = await request.json();
      } catch {
        return json3({ error: "json_invalido" }, 400);
      }
      const em = String(b.email || "").trim().toLowerCase();
      const x = await env2.DB.prepare("SELECT activo,pass_hash FROM usuarios WHERE email=?").bind(em).first();
      if (!x) return json3({ error: "no_existe" }, 404);
      if (!x.activo) return json3({ error: "inactivo" }, 400);
      if (x.pass_hash) return json3({ error: "ya_tiene_clave" }, 400);
      const inv = await nuevaInvitacion(env2, em, url.origin);
      await env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion,id) VALUES (?,?,?,?)").bind(now(), u.email, "invitacion", em).run();
      return json3({ ok: true, ...inv });
    }
    if (request.method === "POST") {
      let b;
      try {
        b = await request.json();
      } catch {
        return json3({ error: "json_invalido" }, 400);
      }
      const em = String(b.email || "").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return json3({ error: "correo_invalido" }, 400);
      const t = now();
      if (path === "usuarios/reset") {
        await env2.DB.batch([
          env2.DB.prepare("UPDATE usuarios SET pass_hash=NULL, pass_salt=NULL, fallos=0, bloqueado_hasta=NULL WHERE email=?").bind(em),
          env2.DB.prepare("DELETE FROM sesiones WHERE email=?").bind(em),
          env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion,id) VALUES (?,?,?,?)").bind(t, u.email, "reset_clave", em)
        ]);
        return json3({ ok: true, ...await nuevaInvitacion(env2, em, url.origin) });
      }
      const rol = ["admin", "equipo", "virtual"].includes(b.rol) ? b.rol : "virtual", nombre = String(b.nombre || "").trim().slice(0, 60) || em, activo = b.activo === false ? 0 : 1;
      if (em === u.email && (rol !== "admin" || !activo)) return json3({ error: "no_puedes_quitarte_admin" }, 400);
      await env2.DB.batch([
        env2.DB.prepare("INSERT INTO usuarios (email,nombre,rol,activo,creado_en) VALUES (?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET nombre=excluded.nombre, rol=excluded.rol, activo=excluded.activo").bind(em, nombre, rol, activo, t),
        ...activo ? [] : [env2.DB.prepare("DELETE FROM sesiones WHERE email=?").bind(em)],
        env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion,id) VALUES (?,?,?,?)").bind(t, u.email, "usuario_" + rol + (activo ? "" : "_inactivo"), em),
        /* Al desactivar, cualquier invitación pendiente deja de servir. */
        ...activo ? [] : [env2.DB.prepare("UPDATE usuarios SET invite_hash=NULL, invite_exp=NULL WHERE email=?").bind(em)]
      ]);
      const y = activo ? await env2.DB.prepare("SELECT pass_hash FROM usuarios WHERE email=?").bind(em).first() : null;
      if (y && !y.pass_hash) return json3({ ok: true, ...await nuevaInvitacion(env2, em, url.origin) });
      return json3({ ok: true });
    }
  }
  if (path === "changes" && request.method === "GET") {
    const since = url.searchParams.get("since") || "";
    const rs = await env2.DB.prepare("SELECT col,id,data,version,updated_at,deleted FROM docs WHERE updated_at > ? ORDER BY updated_at LIMIT 2000").bind(since).all();
    const rows = rs.results.filter((r) => canRead(u.rol, r.col, r.id)).map((r) => ({ col: r.col, id: r.id, v: r.version, t: r.updated_at, del: !!r.deleted, data: r.deleted ? null : JSON.parse(r.data) }));
    return json3({ rows, more: rs.results.length === 2e3, serverTime: now() });
  }
  if (path === "papelera" || path === "papelera/restaurar") {
    if (u.rol !== "admin") return json3({ error: "sin_permiso" }, 403);
    await segInit(env2);
    if (request.method === "GET") {
      const rs = await env2.DB.prepare("SELECT n,col,id,borrado_en,borrado_por,substr(data,1,300) AS muestra FROM papelera ORDER BY n DESC LIMIT 200").all();
      return json3({ items: rs.results || [] });
    }
    if (request.method === "POST" && path === "papelera/restaurar") {
      let b;
      try {
        b = await request.json();
      } catch {
        return json3({ error: "json_invalido" }, 400);
      }
      const p = await env2.DB.prepare("SELECT col,id,data FROM papelera WHERE n=?").bind(parseInt(b.n, 10) || 0).first();
      if (!p) return json3({ error: "no_encontrado" }, 404);
      const t = now();
      await env2.DB.batch([
        env2.DB.prepare("INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES (?,?,?,1,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, version=docs.version+1, updated_at=excluded.updated_at, updated_by=excluded.updated_by, deleted=0").bind(p.col, p.id, p.data, t, u.email),
        env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(t, u.email, "restaurar", p.col, p.id)
      ]);
      return json3({ ok: true, col: p.col, id: p.id });
    }
  }
  if (path === "import" && request.method === "POST") {
    if (u.rol !== "admin") return json3({ error: "sin_permiso" }, 403);
    let body;
    try {
      body = await request.json();
    } catch {
      return json3({ error: "json_invalido" }, 400);
    }
    if (body.formato !== "ansar-respaldo-1" || !body.colecciones) return json3({ error: "formato_invalido" }, 400);
    const t = now(), stmts = [];
    for (const [col, docs] of Object.entries(body.colecciones)) {
      if (!validName(col) || !docs || typeof docs !== "object") continue;
      for (const [id, data] of Object.entries(docs)) {
        if (!validName(id) || !data || typeof data !== "object") continue;
        stmts.push(env2.DB.prepare("INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES (?,?,?,1,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, version=docs.version+1, updated_at=excluded.updated_at, updated_by=excluded.updated_by, deleted=0").bind(col, id, JSON.stringify(data), t, u.email));
      }
    }
    for (let i = 0; i < stmts.length; i += 100) await env2.DB.batch(stmts.slice(i, i + 100));
    await env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(t, u.email, "import", "*", String(stmts.length)).run();
    return json3({ ok: true, total: stmts.length });
  }
  if (path === "doc") {
    let body = {};
    if (request.method !== "GET") {
      try {
        body = await request.json();
      } catch {
        return json3({ error: "json_invalido" }, 400);
      }
    }
    const col = request.method === "GET" ? url.searchParams.get("col") : body.col;
    const id = request.method === "GET" ? url.searchParams.get("id") : body.id;
    if (!validName(col) || !validName(id)) return json3({ error: "ruta_invalida" }, 400);
    if (request.method === "GET") {
      if (!canRead(u.rol, col, id)) return json3({ exists: false });
      const r = await env2.DB.prepare("SELECT data,version,deleted FROM docs WHERE col=? AND id=?").bind(col, id).first();
      return json3(r && !r.deleted ? { exists: true, data: JSON.parse(r.data), v: r.version } : { exists: false });
    }
    if (!canWrite(u.rol, col)) return json3({ error: "sin_permiso" }, 403);
    const t = now();
    if (request.method === "DELETE") {
      if (u.rol !== "admin") {
        let ok = col === "virtual";
        if (col === "llamadas" || col === "virtualLlamadas") {
          const prev = await env2.DB.prepare("SELECT json_extract(data,'$.consignador') AS c FROM docs WHERE col=? AND id=? AND deleted=0").bind(col, id).first();
          ok = !prev || !!u.nombre && prev.c === u.nombre;
        }
        if (!ok) return json3({ error: "sin_permiso" }, 403);
      }
      await segInit(env2);
      await env2.DB.batch([
        /* Copia completa a la papelera antes de vaciar: se puede recuperar. */
        env2.DB.prepare("INSERT INTO papelera (col,id,data,borrado_en,borrado_por) SELECT col,id,data,?,? FROM docs WHERE col=? AND id=? AND deleted=0").bind(t, u.email, col, id),
        env2.DB.prepare("UPDATE docs SET deleted=1, data='{}', version=version+1, updated_at=?, updated_by=? WHERE col=? AND id=?").bind(t, u.email, col, id),
        env2.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(t, u.email, "delete", col, id)
      ]);
      return json3({ ok: true, t });
    }
    if (request.method === "POST") {
      const data = body.data;
      if (!data || typeof data !== "object" || Array.isArray(data)) return json3({ error: "datos_invalidos" }, 400);
      if (u.rol !== "admin" && u.nombre) {
        if (col === "llamadas" || col === "virtualLlamadas") {
          const prev = await env2.DB.prepare("SELECT json_extract(data,'$.consignador') AS c FROM docs WHERE col=? AND id=? AND deleted=0").bind(col, id).first();
          if (!prev) data.consignador = u.nombre;
          else if ("consignador" in data) data.consignador = prev.c ?? u.nombre;
        } else if ((col === "radar" || col === "virtual") && "consignador" in data && data.consignador) {
          data.consignador = u.nombre;
        }
      }
      for (const k of ["url", "link", "linkAviso"]) if (typeof data[k] === "string" && data[k] && !/^https?:\/\//i.test(data[k].trim())) data[k] = "";
      const s = JSON.stringify(data);
      if (s.length > 256 * 1024) return json3({ error: "muy_grande" }, 413);
      const esNuevaCita = col === "agenda" && body.mode !== "update" && !await env2.DB.prepare("SELECT 1 FROM docs WHERE col=? AND id=? AND deleted=0").bind(col, id).first();
      if (body.mode === "update") {
        const cur = await env2.DB.prepare("SELECT 1 FROM docs WHERE col=? AND id=? AND deleted=0").bind(col, id).first();
        if (!cur) return json3({ error: "no_existe" }, 404);
        await env2.DB.prepare("UPDATE docs SET data=json_patch(data, ?), version=version+1, updated_at=?, updated_by=? WHERE col=? AND id=?").bind(s, t, u.email, col, id).run();
      } else {
        await env2.DB.prepare("INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES (?,?,?,1,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, version=docs.version+1, updated_at=excluded.updated_at, updated_by=excluded.updated_by, deleted=0").bind(col, id, s, t, u.email).run();
      }
      if (esNuevaCita && data.fecha && data.estado !== "Cancelada") ctx.waitUntil(notificar(env2, "presencial", { title: "\u{1F4C5} Nueva cita agendada", body: `${data.tipo || "Tasaci\xF3n"} \xB7 ${String(data.fecha).slice(8)}/${String(data.fecha).slice(5, 7)} ${data.hora || ""} \xB7 ${data.nombre || ""} \xB7 ${data.auto || ""}`.replace(/ · $/, ""), url: "/?v=agenda", tag: "cita-" + id }, u.email));
      return json3({ ok: true, t });
    }
  }
  return json3({ error: "no_encontrado" }, 404);
}
__name(onRequest, "onRequest");
__name2(onRequest, "onRequest");
var CIUDADES = {
  // Ansar Automotriz (La Serena): primer cliente de Pulso Motor. Mismo código que los paneles de Pulso Motor SpA
  // (Copiapó y Ovalle), con su marca, su base D1 y su link propios.
  ansar: {
    PM_SLUG: "ansar",
    PM_MARCA: "Ansar Automotriz",
    PM_HASHMARCA: "AnsarAutomotriz",
    PM_APP: "Pulso Motor \xB7 Ansar",
    PM_CIUDAD: "La Serena",
    PM_REGION: "IV Regi\xF3n",
    PM_HASH: "LaSerena",
    PM_HASH2: "Coquimbo",
    PM_IG: "ansarautomotriz",
    PM_INICIO: "2026-11-02",
    PM_INICIO_TXT: "2 nov 2026",
    PM_DIRECCION: "Av. Balmaceda 1351, La Serena, al lado del estadio La Portada, frente al Unimarc.",
    PM_ZONA_RADAR: "La Serena, Coquimbo y el resto de la IV Regi\xF3n",
    PM_COMUNAS: ["La Serena", "Coquimbo", "Ovalle", "Vicu\xF1a", "Andacollo", "La Higuera", "Paihuano", "Monte Patria", "Punitaqui", "R\xEDo Hurtado", "Combarbal\xE1", "Illapel", "Salamanca", "Los Vilos", "Canela"]
  }
};
var ATTR = /* @__PURE__ */ __name2((s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"), "ATTR");
var TIPOS2 = /text\/html|javascript|manifest\+json/;
var SUF = /* @__PURE__ */ __name2((c) => "-pm-" + c.PM_SLUG, "SUF");
function ciudadDe(env2) {
  return CIUDADES[String(env2 && env2.CIUDAD || "ansar").toLowerCase()] || CIUDADES.ansar;
}
__name(ciudadDe, "ciudadDe");
__name2(ciudadDe, "ciudadDe");
async function onRequest2(context2) {
  const { request, env: env2, next } = context2;
  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) return next();
  const c = ciudadDe(env2);
  let req = request;
  const inm = request.headers.get("If-None-Match");
  if (inm && inm.includes(SUF(c))) {
    const h2 = new Headers(request.headers);
    h2.set("If-None-Match", inm.split(SUF(c)).join(""));
    req = new Request(request, { headers: h2 });
  }
  const res = await next(req);
  const ct = res.headers.get("content-type") || "";
  if (res.status !== 200 || !TIPOS2.test(ct)) return res;
  const texto = await res.text();
  if (!texto.includes("{{PM_")) return new Response(texto, res);
  const vals = {
    ...c,
    PM_ORIGIN: url.origin,
    PM_COMUNAS_OPTS: c.PM_COMUNAS.map((n) => `<option value="${ATTR(n)}">`).join("")
  };
  const salida = texto.replace(/\{\{(PM_[A-Z0-9_]+)\}\}/g, (m, k) => k in vals && typeof vals[k] === "string" ? vals[k] : m);
  const h = new Headers(res.headers);
  h.delete("content-length");
  const et = h.get("etag");
  if (et) h.set("etag", et.replace(/"$/, SUF(c) + '"'));
  return new Response(salida, { status: 200, headers: h });
}
__name(onRequest2, "onRequest2");
__name2(onRequest2, "onRequest");
var routes = [
  {
    routePath: "/api/:path*",
    mountPath: "/api",
    method: "",
    middlewares: [],
    modules: [onRequest]
  },
  {
    routePath: "/",
    mountPath: "/",
    method: "",
    middlewares: [onRequest2],
    modules: []
  }
];
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count3 = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count3--;
          if (count3 === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count3++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count3)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
__name2(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name2(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name2(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name2(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name2(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name2(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
__name2(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
__name2(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name2(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
__name2(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
__name2(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
__name2(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
__name2(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
__name2(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
__name2(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
__name2(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");
__name2(pathToRegexp, "pathToRegexp");
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
__name2(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
__name2(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env2, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name2(async (input, init2) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init2);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context2 = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env: env2,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name2(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context2);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env2["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error3) {
      if (isFailOpen) {
        const response = await env2["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error3;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name2((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
var drainBody = /* @__PURE__ */ __name2(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
__name2(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name2(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } catch (e) {
    const error3 = reduceError(e);
    const body = JSON.stringify(error3);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = pages_template_worker_default;
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
__name2(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env2, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env2, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
__name2(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env2, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env2, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");
__name2(__facade_invoke__, "__facade_invoke__");
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  static {
    __name(this, "___Facade_ScheduledController__");
  }
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name2(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name2(function(request, env2, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env2, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env2, ctx) {
      const dispatcher = /* @__PURE__ */ __name2(function(type, init2) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init2.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env2, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env2, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
__name2(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name2((request, env2, ctx) => {
      this.env = env2;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name2((type, init2) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init2.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
__name2(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;

// ../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody2 = /* @__PURE__ */ __name(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default2 = drainBody2;

// ../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError2(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError2(e.cause)
  };
}
__name(reduceError2, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } catch (e) {
    const error3 = reduceError2(e);
    const body = JSON.stringify(error3);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default2 = jsonError2;

// .wrangler/tmp/bundle-nDG3wf/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__2 = [
  middleware_ensure_req_body_drained_default2,
  middleware_miniflare3_json_error_default2
];
var middleware_insertion_facade_default2 = middleware_loader_entry_default;

// ../../../tmp/wr/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__2 = [];
function __facade_register__2(...args) {
  __facade_middleware__2.push(...args.flat());
}
__name(__facade_register__2, "__facade_register__");
function __facade_invokeChain__2(request, env2, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__2(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env2, ctx, middlewareCtx);
}
__name(__facade_invokeChain__2, "__facade_invokeChain__");
function __facade_invoke__2(request, env2, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__2(request, env2, ctx, dispatch, [
    ...__facade_middleware__2,
    finalMiddleware
  ]);
}
__name(__facade_invoke__2, "__facade_invoke__");

// .wrangler/tmp/bundle-nDG3wf/middleware-loader.entry.ts
var __Facade_ScheduledController__2 = class ___Facade_ScheduledController__2 {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__2)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler2(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env2, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env2, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env2, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init2) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__2(
            Date.now(),
            init2.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env2, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__2(request, env2, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler2, "wrapExportedHandler");
function wrapWorkerEntrypoint2(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env2, ctx) => {
      this.env = env2;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init2) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__2(
          Date.now(),
          init2.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__2(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint2, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY2;
if (typeof middleware_insertion_facade_default2 === "object") {
  WRAPPED_ENTRY2 = wrapExportedHandler2(middleware_insertion_facade_default2);
} else if (typeof middleware_insertion_facade_default2 === "function") {
  WRAPPED_ENTRY2 = wrapWorkerEntrypoint2(middleware_insertion_facade_default2);
}
var middleware_loader_entry_default2 = WRAPPED_ENTRY2;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__2 as __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default2 as default
};
//# sourceMappingURL=functionsWorker-0.6498836765877638.js.map
