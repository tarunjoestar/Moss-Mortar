// Moss & Mortar — Standalone Self-Contained Windows EXE Launcher
// Embeds all game HTML/CSS/JS inside the executable as managed resources,
// serves them from an in-memory loopback TcpListener (no admin rights needed),
// and opens a dedicated hardware-accelerated app window with persistent saves.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace MossAndMortarLauncher
{
    static class Program
    {
        static readonly Dictionary<string, byte[]> Assets = new Dictionary<string, byte[]>(StringComparer.OrdinalIgnoreCase);
        static volatile bool Running = true;
        static TcpListener Listener;

        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            LoadEmbeddedAssets();

            string browser = FindAppBrowser();
            if (browser == null)
            {
                MessageBox.Show(
                    "Could not find Microsoft Edge or Google Chrome to host the WebGL 2 window.\nPlease install Edge or Chrome and relaunch MossAndMortar.exe.",
                    "Moss & Mortar",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Warning);
                return;
            }

            // Start private loopback HTTP server on an ephemeral free port (zero URLACL/admin required)
            Listener = new TcpListener(IPAddress.Loopback, 0);
            Listener.Start();
            int port = ((IPEndPoint)Listener.LocalEndpoint).Port;

            Thread serverThread = new Thread(ServeLoop);
            serverThread.IsBackground = true;
            serverThread.Start();

            string url = "http://127.0.0.1:" + port + "/index.html";
            string profileDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "MossAndMortar", "Profile");
            Directory.CreateDirectory(profileDir);

            // Launch dedicated app window with isolated profile so saves persist cleanly
            string args =
                "--app=\"" + url + "\" " +
                "--window-size=1180,810 " +
                "--user-data-dir=\"" + profileDir + "\" " +
                "--no-first-run --no-default-browser-check --disable-features=Translate";

            try
            {
                Process proc = Process.Start(new ProcessStartInfo
                {
                    FileName = browser,
                    Arguments = args,
                    UseShellExecute = false
                });

                if (proc != null)
                {
                    proc.WaitForExit();
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show("Failed to launch Moss & Mortar:\n" + ex.Message, "Moss & Mortar",
                    MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
            finally
            {
                Running = false;
                try { Listener.Stop(); } catch { }
            }
        }

        static void LoadEmbeddedAssets()
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            foreach (string resName in asm.GetManifestResourceNames())
            {
                // Resource names are prefixed "MM/" e.g. "MM/index.html", "MM/src/engine.js"
                if (!resName.StartsWith("MM/", StringComparison.OrdinalIgnoreCase)) continue;
                string webPath = "/" + resName.Substring(3).Replace('\\', '/');
                using (Stream s = asm.GetManifestResourceStream(resName))
                {
                    if (s == null) continue;
                    using (MemoryStream ms = new MemoryStream())
                    {
                        s.CopyTo(ms);
                        Assets[webPath] = ms.ToArray();
                    }
                }
            }
        }

        static string FindAppBrowser()
        {
            string[] candidates = {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe")
            };
            foreach (string p in candidates)
                if (File.Exists(p)) return p;
            return null;
        }

        static string GetMime(string path)
        {
            if (path.EndsWith(".html", StringComparison.OrdinalIgnoreCase)) return "text/html; charset=utf-8";
            if (path.EndsWith(".css", StringComparison.OrdinalIgnoreCase)) return "text/css; charset=utf-8";
            if (path.EndsWith(".js", StringComparison.OrdinalIgnoreCase)) return "application/javascript; charset=utf-8";
            if (path.EndsWith(".json", StringComparison.OrdinalIgnoreCase)) return "application/json; charset=utf-8";
            if (path.EndsWith(".svg", StringComparison.OrdinalIgnoreCase)) return "image/svg+xml";
            if (path.EndsWith(".png", StringComparison.OrdinalIgnoreCase)) return "image/png";
            if (path.EndsWith(".ico", StringComparison.OrdinalIgnoreCase)) return "image/x-icon";
            return "application/octet-stream";
        }

        static void ServeLoop()
        {
            while (Running)
            {
                TcpClient client;
                try { client = Listener.AcceptTcpClient(); }
                catch { break; }

                ThreadPool.QueueUserWorkItem(_ => HandleClient(client));
            }
        }

        static void HandleClient(TcpClient client)
        {
            using (client)
            {
                try
                {
                    client.ReceiveTimeout = 3000;
                    client.SendTimeout = 5000;
                    using (NetworkStream ns = client.GetStream())
                    using (StreamReader reader = new StreamReader(ns, Encoding.ASCII, false, 1024, true))
                    {
                        string reqLine = reader.ReadLine();
                        if (string.IsNullOrEmpty(reqLine)) return;

                        // Drain headers
                        string line;
                        while (!string.IsNullOrEmpty(line = reader.ReadLine())) { }

                        string[] parts = reqLine.Split(' ');
                        string rawPath = parts.Length > 1 ? parts[1] : "/";
                        int qIdx = rawPath.IndexOf('?');
                        if (qIdx >= 0) rawPath = rawPath.Substring(0, qIdx);
                        if (rawPath == "/") rawPath = "/index.html";

                        byte[] body;
                        if (Assets.TryGetValue(rawPath, out body))
                        {
                            string header =
                                "HTTP/1.1 200 OK\r\n" +
                                "Content-Type: " + GetMime(rawPath) + "\r\n" +
                                "Content-Length: " + body.Length + "\r\n" +
                                "Cache-Control: no-store\r\n" +
                                "Connection: close\r\n\r\n";
                            byte[] hBytes = Encoding.ASCII.GetBytes(header);
                            ns.Write(hBytes, 0, hBytes.Length);
                            ns.Write(body, 0, body.Length);
                        }
                        else
                        {
                            byte[] nf = Encoding.UTF8.GetBytes("Not found");
                            string header = "HTTP/1.1 404 Not Found\r\nContent-Length: " + nf.Length + "\r\nConnection: close\r\n\r\n";
                            byte[] hBytes = Encoding.ASCII.GetBytes(header);
                            ns.Write(hBytes, 0, hBytes.Length);
                            ns.Write(nf, 0, nf.Length);
                        }
                    }
                }
                catch { }
            }
        }
    }
}
