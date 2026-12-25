// King.exe: Render'daki oyunu kendi penceresinde açar. Tek başına çalışır, sunucu ya da Node.js gerekmez.
using System;
using System.Diagnostics;
using System.IO;

static class Oyun {
  const string Url = "https://king-2dxt.onrender.com/"; // adres değişirse burayı düzeltip derle.bat'ı çalıştır

  static void Main() {
    foreach (string root in new[] { "ProgramFiles(x86)", "ProgramFiles", "LocalAppData" })
      foreach (string app in new[] { @"Microsoft\Edge\Application\msedge.exe", @"Google\Chrome\Application\chrome.exe" }) {
        string exe = Path.Combine(Environment.GetEnvironmentVariable(root) ?? "", app);
        if (!File.Exists(exe)) continue;
        Process.Start(exe, "--app=" + Url + " --window-size=1280,860");
        return;
      }
    Process.Start(Url); // Edge ya da Chrome yoksa varsayılan tarayıcı
  }
}
