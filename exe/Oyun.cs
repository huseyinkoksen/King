// King.exe: oyunu kendi penceresinde açar. Sunucu kapalıysa önce King-Sunucu.exe'yi başlatır.
using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Threading;
using System.Windows.Forms;

static class Oyun {
  class Client : WebClient {
    protected override WebRequest GetWebRequest(Uri u) {
      WebRequest r = base.GetWebRequest(u);
      r.Timeout = 2000;
      r.Proxy = null;
      return r;
    }
  }
  static bool Ready(string url) {
    try { using (Client c = new Client()) return c.DownloadString(url).Contains("<title>King</title>"); } catch (WebException) { return false; }
  }
  [STAThread]
  static int Main() {
    string port = Environment.GetEnvironmentVariable("PORT");
    string url = "http://localhost:" + (string.IsNullOrEmpty(port) ? "3000" : port) + "/";
    if (!Ready(url)) {
      string server = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "King-Sunucu.exe");
      if (!File.Exists(server)) return Fail("King-Sunucu.exe bulunamadı. İki exe de oyun klasöründe durmalı.");
      Process.Start(server);
      DateTime end = DateTime.Now.AddSeconds(20);
      while (!Ready(url)) {
        if (DateTime.Now > end) return Fail("Sunucu açılamadı. King Sunucu penceresindeki mesaja bak.");
        Thread.Sleep(300);
      }
    }
    foreach (string root in new[] { "ProgramFiles(x86)", "ProgramFiles", "LocalAppData" })
      foreach (string app in new[] { @"Microsoft\Edge\Application\msedge.exe", @"Google\Chrome\Application\chrome.exe" }) {
        string exe = Path.Combine(Environment.GetEnvironmentVariable(root) ?? "", app);
        if (!File.Exists(exe)) continue;
        Process.Start(exe, "--app=" + url + " --window-size=1280,860");
        return 0;
      }
    Process.Start(url); // Edge ya da Chrome yoksa varsayılan tarayıcı
    return 0;
  }
  static int Fail(string text) {
    MessageBox.Show(text, "King", MessageBoxButtons.OK, MessageBoxIcon.Warning);
    return 1;
  }
}
