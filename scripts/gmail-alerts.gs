/**
 * LacakKarirku: sends job-alert emails to the app once an hour.
 * Setup: docs/setup-gmail-alerts.md. Script Properties needed:
 *   INGEST_URL    = https://lacakkarirku.vercel.app/api/ingest/email
 *   INGEST_SECRET = the same value as INGEST_SECRET on Vercel
 */
var SEARCH = 'label:job-alerts newer_than:2d -label:lk-sent';
var PER_REQUEST = 10;
var MAX_HTML = 45000; // keeps 10 messages under the endpoint's 512 KB cap

function forwardJobAlerts() {
  var props = PropertiesService.getScriptProperties();
  var url = props.getProperty('INGEST_URL');
  var secret = props.getProperty('INGEST_SECRET');
  if (!url || !secret) throw new Error('Set INGEST_URL and INGEST_SECRET in Project Settings > Script Properties');
  var sentLabel = GmailApp.getUserLabelByName('lk-sent') || GmailApp.createLabel('lk-sent');

  var threads = GmailApp.search(SEARCH, 0, 50);
  var queue = [];
  threads.forEach(function (thread) {
    thread.getMessages().forEach(function (m) {
      queue.push({ thread: thread, message: { id: m.getId(), from: m.getFrom(), subject: m.getSubject(), html: m.getBody().slice(0, MAX_HTML) } });
    });
  });

  var failedThreads = {};
  for (var i = 0; i < queue.length; i += PER_REQUEST) {
    var chunk = queue.slice(i, i + PER_REQUEST);
    var res = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + secret },
      payload: JSON.stringify({ messages: chunk.map(function (q) { return q.message; }) }),
      muteHttpExceptions: true,
    });
    var failed = {};
    if (res.getResponseCode() !== 200) {
      console.warn('LacakKarirku answered ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200));
      chunk.forEach(function (q) { failed[q.message.id] = true; });
    } else {
      JSON.parse(res.getContentText()).results.forEach(function (r) {
        if (r.error) failed[r.id] = true;
        else console.log(r.source + ': ' + r.found + ' found, ' + r.inserted + ' new');
      });
    }
    chunk.forEach(function (q) { if (failed[q.message.id]) failedThreads[q.thread.getId()] = true; });
  }
  // Only fully sent threads get the label; the rest are tried again next hour.
  threads.forEach(function (thread) {
    if (!failedThreads[thread.getId()]) thread.addLabel(sentLabel);
  });
}

/** Run once by hand: creates the hourly trigger. */
function install() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'forwardJobAlerts') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('forwardJobAlerts').timeBased().everyHours(1).create();
  forwardJobAlerts();
}
