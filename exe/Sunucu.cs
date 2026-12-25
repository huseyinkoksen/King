// King-Sunucu.exe: sunucuyu kendi penceresinde açar. Pencere kapanınca sunucu da kapanır.
using System;
using System.Diagnostics;
using System.IO;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text;

static class Sunucu {
  static int Main() {
    Console.Title = "King Sunucu";
    Console.OutputEncoding = Encoding.UTF8;
    TieChildren();
    string dir = AppDomain.CurrentDomain.BaseDirectory;
    int port;
    if (!int.TryParse(Environment.GetEnvironmentVariable("PORT"), out port)) port = 3000;
    if (!File.Exists(Path.Combine(dir, "server.js"))) return Fail("server.js bulunamadı. Bu dosya oyun klasöründe durmalı.");
    if (Busy(port)) return Fail("Sunucu zaten açık (ya da " + port + " portunu başka bir program kullanıyor).");
    try {
      ProcessStartInfo info = new ProcessStartInfo("node", "server.js");
      info.WorkingDirectory = dir;
      info.UseShellExecute = false; // aynı pencerede çalışsın
      using (Process p = Process.Start(info)) p.WaitForExit();
    } catch (System.ComponentModel.Win32Exception) {
      return Fail("Node.js bulunamadı. https://nodejs.org adresinden LTS sürümünü kur.");
    }
    return Fail("Sunucu kapandı.");
  }
  // Bu program nasıl kapanırsa kapansın node ve cloudflared da kapansın (Windows iş nesnesi).
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateJobObject(IntPtr security, string name);
  [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr job, int type, IntPtr info, int size);
  [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
  static void TieChildren() {
    IntPtr job = CreateJobObject(IntPtr.Zero, null);
    int size = IntPtr.Size == 8 ? 144 : 112; // JOBOBJECT_EXTENDED_LIMIT_INFORMATION
    IntPtr info = Marshal.AllocHGlobal(size);
    Marshal.Copy(new byte[size], 0, info, size);
    Marshal.WriteInt32(info, 16, 0x2000); // LimitFlags = KILL_ON_JOB_CLOSE
    if (SetInformationJobObject(job, 9, info, size)) AssignProcessToJobObject(job, Process.GetCurrentProcess().Handle);
    Marshal.FreeHGlobal(info);
  }
  static bool Busy(int port) {
    try { using (TcpClient c = new TcpClient("localhost", port)) return true; } catch (SocketException) { return false; }
  }
  static int Fail(string text) {
    Console.WriteLine("\n" + text + "\nKapatmak için Enter'a bas.");
    Console.ReadLine();
    return 1;
  }
}
