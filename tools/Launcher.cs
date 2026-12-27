using System;
using System.IO;
using System.Diagnostics;
using System.Net;
using System.Threading;
using System.Windows.Forms;
class Sky {
    const string Home = "http://127.0.0.1:24680/";
    static bool Ready(){
        var req=(HttpWebRequest)WebRequest.Create(Home+"api/ping");
        req.Timeout=850;
        req.Proxy=null;
        req.AllowAutoRedirect=false;
        try{
            using(var r=req.GetResponse())
            using(var input=new StreamReader(r.GetResponseStream()))return input.ReadToEnd().Contains("aosora-vndb");
        }catch(WebException){return false;}
    }
    [STAThread]
    static int Main(string[] args){
        bool test=args.Length>0 && args[0]=="--check";
        try{
            string dir=AppDomain.CurrentDomain.BaseDirectory;
            if(!Ready()){
                string node=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),@"nodejs\node.exe");
                if(!File.Exists(node))node="node.exe";
                var start=new ProcessStartInfo(node,"server.mjs --desktop");
                start.WorkingDirectory=dir;
                start.UseShellExecute=false;
                start.CreateNoWindow=true;
                start.WindowStyle=ProcessWindowStyle.Hidden;
                start.EnvironmentVariables["AOSORA_PORT"]="24680";
                using(var child=Process.Start(start)){
                    for(int i=0;i<30;i++){Thread.Sleep(230);if(Ready())break;if(child.HasExited)break;}
                }
            }
            if(!Ready())throw new Exception("本地服务没有启动。请确认程序与 public、src、server.mjs 和 services.mjs 放在同一目录，且 24680 端口可用。");
            if(!test)Process.Start(new ProcessStartInfo(Home){UseShellExecute=true});
            return 0;
        }catch(Exception e){
            if(!test)MessageBox.Show(e.Message+"\n需要 Node.js 22 或更新版本。","旮VN旯 · VNDB",MessageBoxButtons.OK,MessageBoxIcon.Warning);
            return 1;
        }
    }
}
