package io.github.xjmxjm0.gavnla

import android.app.Activity
import android.os.Bundle
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.net.Uri
import android.content.Intent
import android.graphics.Color
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.widget.FrameLayout
import android.webkit.*
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.net.URL
import javax.net.ssl.HttpsURLConnection
import java.util.concurrent.Executors

private const val ORIGIN = "https://appassets.androidplatform.net"
private const val SITE = "https://vndb.org/"
private const val PICK = 51
private const val BACKUP = 52
private val thread = Regex("""(?:[tw][1-9]\d{0,8}(?:[/.][1-9]\d{0,6})?|t/(?:all|ge|db|an|v|p|u|v[1-9]\d{0,8})(?:\?p=[1-9]\d{0,4})?|v[1-9]\d{0,8}/reviews)""")
private val assetsList = Regex("""(?:index\.html|app\.(?:js|css)|(?:wordmark|icon)\.svg|covers/v[1-9]\d*\.jpg)""")
private val api = Regex("""https://api\.vndb\.org/kana/(?:vn|release|character|producer|staff|tag|trait|quote|ulist)""")
private val patch = Regex("""https://api\.vndb\.org/kana/ulist/v[1-9]\d*""")
private val feed = Regex("""https://vndb\.org/feeds/(?:posts|announcements)\.atom""")
private const val MEMORY = "https://api.mymemory.translated.net/get?"
private const val DEEP = "https://api.deepseek.com/chat/completions"
private val mimeTypes=mapOf("js" to "text/javascript","css" to "text/css","html" to "text/html","svg" to "image/svg+xml","jpg" to "image/jpeg")
private fun blocked()=WebResourceResponse("text/plain","utf-8",403,"Not permitted",emptyMap(),ByteArrayInputStream(byteArrayOf()))

@Suppress("DEPRECATION")
class MainActivity : Activity(){
 private lateinit var web:WebView
 private lateinit var host:FrameLayout
 private val work=Executors.newFixedThreadPool(5)
 private val ui=Handler(Looper.getMainLooper())
 private var channel:WebMessagePort?=null
 private var pickCallback:ValueCallback<Array<Uri>>?=null
 private var exportData:Pair<Int,String>?=null
 private var webReader:WebView?=null
 private val pages=java.util.ArrayDeque<Pair<Int,String>>()
 private var closed=false
 private var generation=0
 private val extract by lazy { assets.open("extract.js").bufferedReader().use {it.readText()} }
 override fun onCreate(savedInstanceState:Bundle?){
  super.onCreate(savedInstanceState)
  web=WebView(this)
  host=FrameLayout(this)
  host.setBackgroundColor(Color.rgb(251,250,247))
  host.addView(web,FrameLayout.LayoutParams(-1,-1))
  setContentView(host)
  if(Build.VERSION.SDK_INT>=30){
   window.setDecorFitsSystemWindows(false)
   host.setOnApplyWindowInsetsListener {v,i->
    val inset=i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime())
    v.setPadding(inset.left,inset.top,inset.right,inset.bottom)
    i
   }
   host.requestApplyInsets()
  }
  bars(false)
  with(web.settings){
   javaScriptEnabled=true
   domStorageEnabled=true
   allowFileAccess=false
   allowContentAccess=false
   allowUniversalAccessFromFileURLs=false
   allowFileAccessFromFileURLs=false
   javaScriptCanOpenWindowsAutomatically=false
   setSupportMultipleWindows(false)
   mixedContentMode=WebSettings.MIXED_CONTENT_NEVER_ALLOW
   textZoom=100
  }
  web.overScrollMode=View.OVER_SCROLL_IF_CONTENT_SCROLLS
  web.webChromeClient=object:WebChromeClient(){
   override fun onShowFileChooser(w:WebView,c:ValueCallback<Array<Uri>>,p:FileChooserParams):Boolean{
    if(pickCallback!=null){c.onReceiveValue(null);return true}
    val json=p.acceptTypes.any {it.contains("json")}
    pickCallback=c
    try{
     startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).apply{
      addCategory(Intent.CATEGORY_OPENABLE)
      type=if(json)"application/json" else "image/*"
      if(!json)putExtra(Intent.EXTRA_MIME_TYPES,arrayOf("image/png","image/jpeg","image/webp"))
     },PICK)
    }catch(_:Exception){pickCallback=null;c.onReceiveValue(null)}
    return true
   }
  }
  web.webViewClient=object:WebViewClient(){
   override fun shouldOverrideUrlLoading(w:WebView,r:WebResourceRequest):Boolean{
    if(!r.isForMainFrame)return true
    if(r.url.toString().substringBefore('#')==ORIGIN+"/index.html")return false
    if(r.hasGesture())try{external(r.url.toString())}catch(_:Exception){}
    return true
   }
   override fun shouldInterceptRequest(w:WebView,r:WebResourceRequest):WebResourceResponse?{
    val u=r.url
    if(u.scheme!="https"||r.method!="GET")return blocked()
    if(u.authority=="t.vndb.org"&&!r.isForMainFrame)return null
    if(u.authority!="appassets.androidplatform.net")return blocked()
    val name=u.path?.removePrefix("/")?.ifEmpty{"index.html"}?:return blocked()
    if(!assetsList.matches(name))return blocked()
    return try{
     val hdr=mapOf(
      "Content-Security-Policy" to "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://t.vndb.org; connect-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'",
      "Cache-Control" to "no-store","X-Content-Type-Options" to "nosniff")
     WebResourceResponse(mimeTypes[name.substringAfterLast('.')],"utf-8",200,"OK",hdr,assets.open("site/"+name))
    }catch(_:Exception){blocked()}
   }
   override fun onPageFinished(w:WebView,url:String){
    if(url.substringBefore('#')!=ORIGIN+"/index.html"||closed||channel!=null)return
    val pipe=w.createWebMessageChannel()
    channel=pipe[0]
    pipe[0].setWebMessageCallback(object:WebMessagePort.WebMessageCallback(){
     override fun onMessage(port:WebMessagePort,msg:WebMessage){
      val data=msg.data?:return
      if(data.length>4200000)return
      val obj=try{JSONObject(data)}catch(_:Exception){return}
      val id=obj.optInt("id",-1)
      if(id<=0)return
      serve(id,obj)
     }
    })
    w.postWebMessage(WebMessage("gavnla-port",arrayOf(pipe[1])),Uri.parse(ORIGIN))
   }
   override fun onPageStarted(w:WebView,url:String,icon:android.graphics.Bitmap?){
    if(url.substringBefore('#')==ORIGIN+"/index.html"){channel?.close();channel=null}
   }
  }
  if(Build.VERSION.SDK_INT>=33){
   onBackInvokedDispatcher.registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT){back()}
  }
  web.loadUrl(ORIGIN+"/index.html")
 }
 private fun bars(night:Boolean){
  val c=if(night)Color.rgb(23,22,27) else Color.rgb(251,250,247)
  host.setBackgroundColor(c)
  window.statusBarColor=c;window.navigationBarColor=c
  if(Build.VERSION.SDK_INT>=30){
   val flags=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
   window.insetsController?.setSystemBarsAppearance(if(night)0 else flags,flags)
  }else window.decorView.systemUiVisibility=if(night)0 else View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
 }
 private fun reply(id:Int,result:Any?=null,error:String?=null){
  val body=JSONObject().put("id",id).put("value",result).put("error",error).toString()
  ui.post{if(!closed)try{channel?.postMessage(WebMessage(body))}catch(_:Exception){}}
 }
 private fun external(url:String){
  val u=Uri.parse(url)
  require((u.scheme=="https"||u.scheme=="http")&&!u.host.isNullOrBlank()&&u.userInfo==null)
  startActivity(Intent(Intent.ACTION_VIEW,u).addCategory(Intent.CATEGORY_BROWSABLE))
 }
 private fun serve(id:Int,r:JSONObject){
  val url=r.optString("url")
  try{
   when(r.optString("op")){
    "external"->{external(url);reply(id,true)}
    "bars"->{bars(r.optBoolean("night"));reply(id,true)}
    "backup"->{
     if(exportData!=null){reply(id,error="请先完成上一次导出");return}
     val text=r.getString("data")
     require(text.toByteArray().size<=3500000)
     exportData=id to text
     try{startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).apply{
      type="application/json";addCategory(Intent.CATEGORY_OPENABLE);putExtra(Intent.EXTRA_TITLE,"旮VN旯书架.json")
     },BACKUP)}catch(e:Exception){exportData=null;throw e}
    }
    "http"->work.execute{
     try{reply(id,http(r))}catch(_:Exception){reply(id,error="网络请求失败")}
    }
    "read"->{
     require(url.startsWith(SITE)&&thread.matches(url.removePrefix(SITE)))
     if(pages.size>=2){reply(id,error="其他讨论正在加载，请稍后再试。");return}
     pages.add(id to url)
     readNext()
    }
    else->reply(id,error="未知操作")
   }
  }catch(_:Exception){reply(id,error="无法执行此操作，请检查文件或系统设置。")}
 }
 private fun http(r:JSONObject):JSONObject{
  val url=r.getString("url")
  val m=r.getString("method")
  val token=r.optString("auth")
  require(when(m){
   "GET"->url=="https://api.vndb.org/kana/authinfo"||url=="https://api.vndb.org/kana/stats"||feed.matches(url)||url.startsWith(MEMORY)
   "POST"->url==DEEP||api.matches(url)
   "PATCH"->patch.matches(url)
   else->false
  })
  val a=URL(url).openConnection() as HttpsURLConnection
  try{
   a.instanceFollowRedirects=false
   a.useCaches=false;a.connectTimeout=15500;a.readTimeout=if(url==DEEP)100000 else 20000
   a.requestMethod=m
   a.setRequestProperty("User-Agent","GaVNLa/0.1 (Android VNDB browser)")
   a.setRequestProperty("Accept",if(feed.matches(url))"application/atom+xml" else "application/json")
   if(token.isNotEmpty()){
    require(token.length<=512&&token.none{it=='\n'||it=='\r'})
    require(if(url==DEEP)token.startsWith("Bearer ") else url.startsWith("https://api.vndb.org/kana/")&&token.startsWith("Token "))
    a.setRequestProperty("Authorization",token)
   }
   if(m!="GET"){
    val body=r.getString("body").toByteArray()
    a.doOutput=true;a.setFixedLengthStreamingMode(body.size)
    a.setRequestProperty("Content-Type","application/json")
    a.outputStream.use{it.write(body)}
   }
   val status=a.responseCode
   val stream=if(status in 200..299)a.inputStream else a.errorStream
   val text=stream?.use{readText(it)}?:""
   return JSONObject().put("status",status).put("raw",text)
  }finally{a.disconnect()}
 }
 private fun readText(input:InputStream):String{
  val out=ByteArrayOutputStream()
  val part=ByteArray(16384)
  while(true){
   val n=input.read(part)
   if(n<0)break
   require(out.size()+n<=6_000_000)
   out.write(part,0,n)
  }
  return out.toString("UTF-8")
 }
// Each public thread gets its own unprivileged renderer, without a message channel.
 private fun readNext(){
  if(closed||webReader!=null||pages.isEmpty())return
  val (id,url)=pages.removeFirst()
  val number=++generation
  val w=WebView(this)
  webReader=w
  w.settings.apply{
   javaScriptEnabled=true;allowFileAccess=false;allowContentAccess=false
   blockNetworkImage=true;domStorageEnabled=true
   mixedContentMode=WebSettings.MIXED_CONTENT_NEVER_ALLOW
  }
  w.isFocusable=false;w.importantForAccessibility=View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
  host.addView(w,0,FrameLayout.LayoutParams(1,1))
  var unavailable=0
  fun finish(data:JSONObject?){
   if(closed||number!=generation||webReader!==w)return
   webReader=null
   host.removeView(w);w.stopLoading();w.destroy()
   if(data!=null)reply(id,data) else reply(id,error=if(unavailable>0)"VNDB 暂时未提供完整页面。请稍后重试或在原站查看。" else "暂时无法读取这条公开讨论。可稍后重试或到原站查看。")
   ui.post{readNext()}
  }
  w.webViewClient=object:WebViewClient(){
   override fun onReceivedHttpError(view:WebView,r:WebResourceRequest,response:WebResourceResponse){
    if(!r.isForMainFrame)return
    unavailable++
    if(response.statusCode!=503||unavailable>=2)ui.post{finish(null)}
   }
   override fun shouldOverrideUrlLoading(view:WebView,r:WebResourceRequest):Boolean=
    !r.isForMainFrame||r.url.toString().substringBefore('#')!=url
   override fun shouldInterceptRequest(view:WebView,r:WebResourceRequest):WebResourceResponse?{
    val u=r.url
    val allowed=u.scheme=="https"&&u.authority in setOf("vndb.org","s.vndb.org","t.vndb.org")
    if(!allowed||r.method!="GET"||r.isForMainFrame&&u.toString().substringBefore('#')!=url)return blocked()
    return null
   }
  }
  val kind=if(url.startsWith(SITE+"t/"))"board" else if(url.endsWith("/reviews"))"reviews" else "thread"
  val code=extract+"("+JSONObject.quote(kind)+")"
  fun collect(){
   if(closed||number!=generation||webReader!==w)return
   if(w.url?.substringBefore('#')!=url){ui.postDelayed({collect()},450);return}
   w.evaluateJavascript(code){raw->
    if(closed||number!=generation||webReader!==w)return@evaluateJavascript
    val result=try{if(raw.length<=3000000)JSONObject(raw) else null}catch(_:Exception){null}
    if(result!=null)ui.post{finish(result)} else ui.postDelayed({collect()},580)
   }
  }
  w.loadUrl(url)
  ui.postDelayed({collect()},750)
  ui.postDelayed({finish(null)},22400)
 }
 override fun onActivityResult(code:Int,status:Int,data:Intent?){
  super.onActivityResult(code,status,data)
  val u=data?.data?.takeIf{status==RESULT_OK&&it.scheme=="content"}
  if(code==PICK){
   pickCallback?.onReceiveValue(u?.let{arrayOf(it)});pickCallback=null
  }else if(code==BACKUP){
   val (id,text)=exportData?:return
   exportData=null
   if(u==null){reply(id,error="已取消导出");return}
   work.execute{
    try{
     val output=contentResolver.openOutputStream(u,"wt")?:throw Exception()
     output.use{it.write(text.toByteArray())}
     reply(id,true)
    }catch(_:Exception){reply(id,error="无法写入所选位置。")}
   }
  }
 }
 private fun back(){
  web.evaluateJavascript("typeof window.mobileReturn==='function' && window.mobileReturn()"){
   if(it!="true"&&!closed)moveTaskToBack(true)
  }
 }
 @Suppress("OVERRIDE_DEPRECATION")
 override fun onBackPressed(){back()}
 override fun onDestroy(){
  closed=true;ui.removeCallbacksAndMessages(null)
  channel?.close();channel=null;pickCallback?.onReceiveValue(null);pickCallback=null
  work.shutdownNow()
  host.removeAllViews();webReader?.destroy();web.destroy()
  super.onDestroy()
 }
}
