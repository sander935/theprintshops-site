/* The Print Shop — file upload widget.
   Used by the Send a file page, the quote page and the quote pop-up.
   Copied as-is to /assets/upload-widget.js by build.js (no bundling needed).

   TPSUpload.mount(container, {compact}) renders a drop zone and file list into container and returns:
     .count()                      number of files ready or uploaded
     .busy()                       true while uploading
     .upload({name, email}, onStatus) -> Promise<{sid, ok:[{pathname,name}], failed:[name]}>
     .reset()                      clear the list
   Files go straight from the browser to the shop's private storage. The upload library
   (/assets/blob-client.js) is only loaded once someone adds a file. */
(function () {
  var MAX = 500 * 1024 * 1024, MAXFILES = 25, BIG = 25 * 1024 * 1024;
  var OK = ["pdf","ai","eps","ps","psd","indd","idml","inx","zip","rar","7z","sit","sitx","jpg","jpeg","png","tif","tiff","gif","bmp","heic","webp","svg","doc","docx","xls","xlsx","csv","ppt","pptx","pub","txt","rtf","odt","cdr","qxp","pages","key","numbers","afdesign","afpub","afphoto","dwg","dxf"];
  var clientPromise = null;

  function loadClient() {
    if (window.tpsBlobUpload) return Promise.resolve(window.tpsBlobUpload);
    if (clientPromise) return clientPromise;
    clientPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "/assets/blob-client.js";
      s.async = true;
      s.onload = function () { window.tpsBlobUpload ? resolve(window.tpsBlobUpload) : reject(new Error("load")); };
      s.onerror = function () { clientPromise = null; reject(new Error("load")); };
      document.head.appendChild(s);
    });
    return clientPromise;
  }
  function fmt(n) { return n >= 1073741824 ? (n / 1073741824).toFixed(2) + " GB" : n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  function ext(n) { var i = n.lastIndexOf("."); return i < 0 ? "" : n.slice(i + 1).toLowerCase(); }
  function esc(t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }
  function safe(n) {
    var e = ext(n), b = e ? n.slice(0, -(e.length + 1)) : n;
    b = b.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/-+/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 120) || "file";
    return e ? b + "." + e : b;
  }
  function newSid() {
    var a = new Uint8Array(18); (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return (b % 36).toString(36); }).join("");
  }
  var uid = 0;

  function mount(root, opts) {
    opts = opts || {};
    var id = "tpsup" + (++uid);
    root.classList.add("sf-widget");
    if (opts.compact) root.classList.add("compact");
    root.innerHTML =
      '<label class="sf-drop" for="' + id + '">' +
      '<input id="' + id + '" type="file" multiple>' +
      (opts.compact ? '<b>Attach files</b> <span>(optional)</span> or drag them here'
                    : '<b>Drag files here</b> or <u>choose files</u>') +
      '<small>Up to 25 files, 500 MB each. PDF is best. We also take AI, EPS, PSD, InDesign (as a ZIP), JPG, PNG, TIFF, Word and more.</small>' +
      '</label><ul class="sf-list" aria-live="polite"></ul><div class="sf-note" role="status"></div>';
    var input = root.querySelector("input"), drop = root.querySelector(".sf-drop"),
        list = root.querySelector(".sf-list"), note = root.querySelector(".sf-note");
    var items = [], busy = false, sid = null;

    function say(t) { note.innerHTML = t || ""; note.style.display = t ? "block" : "none"; }
    function render() {
      list.innerHTML = "";
      items.forEach(function (it, i) {
        var li = document.createElement("li"); li.className = "sf-item " + it.status;
        var st = it.status === "uploading" ? Math.round(it.pct) + "%" : it.status === "done" ? "Uploaded" : it.status === "error" ? "Failed" : fmt(it.file.size);
        li.innerHTML = '<span class="n">' + esc(it.file.name) + '</span><span class="s">' + st + "</span>" +
          (busy || it.status === "done" ? "" : '<button type="button" class="x" aria-label="Remove ' + esc(it.file.name) + '">&times;</button>') +
          '<span class="bar"><i style="width:' + (it.status === "done" ? 100 : it.pct) + '%"></i></span>' +
          (it.err ? '<span class="e">' + esc(it.err) + "</span>" : "");
        var x = li.querySelector(".x"); if (x) x.addEventListener("click", function () { items.splice(i, 1); render(); });
        list.appendChild(li);
      });
    }
    function add(fl) {
      var notes = [];
      for (var i = 0; i < fl.length; i++) {
        var f = fl[i];
        if (items.length >= MAXFILES) { notes.push("You can send up to " + MAXFILES + " files at a time."); break; }
        if (OK.indexOf(ext(f.name)) < 0) { notes.push(esc(f.name) + ": this file type isn't accepted. Try a PDF or ZIP."); continue; }
        if (f.size > MAX) { notes.push(esc(f.name) + " is over 500 MB. Please call us and we'll arrange another way."); continue; }
        if (!f.size) { notes.push(esc(f.name) + " is empty."); continue; }
        if (items.some(function (it) { return it.file.name === f.name && it.file.size === f.size; })) continue;
        items.push({ file: f, status: "ready", pct: 0 });
      }
      if (items.length) loadClient().catch(function () {});
      render(); say(notes.join("<br>"));
    }
    input.addEventListener("change", function () { add(input.files); input.value = ""; });
    ["dragenter", "dragover"].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); if (!busy) drop.classList.add("over"); }); });
    ["dragleave", "drop"].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove("over"); }); });
    drop.addEventListener("drop", function (e) { if (!busy && e.dataTransfer && e.dataTransfer.files) add(e.dataTransfer.files); });
    window.addEventListener("beforeunload", function (e) { if (busy) { e.preventDefault(); e.returnValue = ""; } });

    function upload(who) {
      var todo = items.filter(function (it) { return it.status !== "done"; });
      if (!sid) sid = newSid();
      var already = items.filter(function (it) { return it.status === "done"; });
      if (!todo.length) return Promise.resolve({ sid: sid, ok: already.map(function (it) { return { pathname: it.pathname, name: it.file.name }; }), failed: [] });
      busy = true; root.classList.add("busy"); say("");
      todo.forEach(function (it) { it.status = "queued"; it.pct = 0; it.err = ""; }); render();
      var day = new Date().toISOString().slice(0, 10), payload = JSON.stringify({ sid: sid, name: who.name, email: who.email });
      return loadClient().then(function (put) {
        return new Promise(function (resolve) {
          var queue = todo.slice(), running = 0;
          function next() {
            if (!queue.length) { if (!running) resolve(); return; }
            var it = queue.shift(); running++; it.status = "uploading"; render();
            put("uploads/" + day + "/" + sid + "/" + safe(it.file.name), it.file, {
              access: "private", handleUploadUrl: "/api/upload/", clientPayload: payload, multipart: it.file.size > BIG,
              onUploadProgress: function (p) {
                it.pct = p.percentage || 0; var li = list.children[items.indexOf(it)];
                if (li) { li.querySelector("i").style.width = it.pct + "%"; li.querySelector(".s").textContent = Math.round(it.pct) + "%"; }
              }
            }).then(function (b) { it.status = "done"; it.pathname = b.pathname; })
              .catch(function (err) { it.status = "error"; it.err = /file_type/.test(String(err && err.message)) ? "This file type isn't accepted." : "Upload failed. Check your connection and try again."; })
              .then(function () { running--; render(); next(); });
          }
          next(); next();
        });
      }, function () {
        todo.forEach(function (it) { it.status = "error"; it.err = "The uploader couldn't load. Check your connection and try again."; });
      }).then(function () {
        busy = false; root.classList.remove("busy"); render();
        var ok = items.filter(function (it) { return it.status === "done"; }), bad = items.filter(function (it) { return it.status === "error"; });
        return { sid: sid, ok: ok.map(function (it) { return { pathname: it.pathname, name: it.file.name }; }), failed: bad.map(function (it) { return it.file.name; }) };
      });
    }
    function reset() { items = []; sid = null; render(); say(""); }
    function keepFailed() { items = items.filter(function (it) { return it.status === "error"; }); sid = null; render(); }
    return { count: function () { return items.length; }, busy: function () { return busy; }, upload: upload, reset: reset, keepFailed: keepFailed };
  }
  window.TPSUpload = { mount: mount };
})();
