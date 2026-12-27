package com.r0men.spoolpress;
import android.app.*;
import android.content.*;
import android.os.*;
import android.nfc.*;
import android.nfc.tech.NfcA;
import android.webkit.*;
import java.util.Arrays;
import java.util.concurrent.atomic.AtomicBoolean;

public class Main extends Activity {
 private WebView web;
 private NfcAdapter adapter;
 private volatile AlertDialog waiting;
 private final AtomicBoolean busy=new AtomicBoolean();
 private boolean resumed;
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  adapter=NfcAdapter.getDefaultAdapter(this);
  web=new WebView(this);web.setBackgroundColor(0xff071426);
  // Apply insets to the container so even fixed WebView elements stay in bounds.
  android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
  frame.setBackgroundColor(0xff071426);
  frame.addView(web,new android.widget.FrameLayout.LayoutParams(-1,-1));
  frame.setOnApplyWindowInsetsListener((v,i)->{
   if(Build.VERSION.SDK_INT>=30){
    android.graphics.Insets edges=i.getInsets(android.view.WindowInsets.Type.systemBars()
     |android.view.WindowInsets.Type.displayCutout()|android.view.WindowInsets.Type.ime());
    v.setPadding(edges.left,edges.top,edges.right,edges.bottom);
    return android.view.WindowInsets.CONSUMED;
   }
   v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
   return i.consumeSystemWindowInsets();
  });
  setContentView(frame);
  frame.requestApplyInsets();
  WebSettings settings=web.getSettings();
  settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);settings.setBlockNetworkLoads(true);
  settings.setJavaScriptEnabled(true);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
  });
  web.addJavascriptInterface(new Ui(),"Phone");
  web.loadUrl("file:///android_asset/index.html");
 }
 private final class Ui {
  @JavascriptInterface public void read(){runOnUiThread(()->start("read",null,""));}
  @JavascriptInterface public void restore(){runOnUiThread(()->start("restore",null,""));}
  @JavascriptInterface public void prepare(String mode,String hex,String label){
   if(!"write".equals(mode)&&!"verify".equals(mode))return;
   byte[] p=Card.bytes(hex);
   runOnUiThread(()->start(mode,p,label));
  }
  @JavascriptInterface public void help(){runOnUiThread(()->message("Spoolpress · Android 0.4.2",
   "Enable NFC, unlock your phone and hold one NTAG213, 215 or 216 against its NFC antenna. Remove other cards.\n\nRead tag shows the CANVAS fields and raw spool pages. Select a color and check the nozzle range and net weight against the label. Write tag scans first, asks for confirmation, then requires a second tap of the same sticker. Keep it still until verified.\n\nVerify compares the selected profile without checking the date. Restore backup returns the last saved filament area for this tag. Backups are local and removed if you clear storage or uninstall.\n\nCheck the printer’s material and color before confirming the CANVAS slot. This experimental format may show ELEGOO or a generic material. Multicolor uses one RGB value.\n\nCatalog from Open Filament Database. Layout based on community observations from Savion and DnG-Crafts.\n\n"+license()));}
 }
 private String license(){
  try(java.io.InputStream in=getAssets().open("license.txt");java.util.Scanner s=new java.util.Scanner(in,"UTF-8")){return s.useDelimiter("\\A").next();}catch(Exception e){return "MIT license bundled in assets/license.txt";}
 }
 protected void onResume(){super.onResume();resumed=true;}
 protected void onPause(){resumed=false;if(waiting!=null)waiting.dismiss();disable();super.onPause();}
 protected void onDestroy(){web.removeJavascriptInterface("Phone");web.destroy();super.onDestroy();}
 private void disable(){if(adapter!=null)try{adapter.disableReaderMode(this);}catch(Exception ignored){}}
 private void message(String title,String body){
  if(resumed)new AlertDialog.Builder(this,getResources().getIdentifier("BlueDialog","style",getPackageName())).setTitle(title).setMessage(body).setPositiveButton("Done",null).show();
 }
 private static final class Job{
  Card.Chip chip;String mode,label,id;byte[] target,prior;
  Job(String m,byte[] p,String l){mode=m;target=p;label=l;}
 }
 private void start(String m,byte[] p,String l){listen(new Job(m,p,l));}
 private void listen(Job j){
  if(!resumed||waiting!=null||busy.get())return;
  if(adapter==null){message("No NFC reader","This device needs NFC hardware.");return;}
  if(!adapter.isEnabled()){new AlertDialog.Builder(this,getResources().getIdentifier("BlueDialog","style",getPackageName())).setTitle("Turn on NFC").setMessage("Enable NFC in Android settings, then try again.").setPositiveButton("Settings",(d,i)->startActivity(new Intent(android.provider.Settings.ACTION_NFC_SETTINGS))).setNegativeButton("Close",null).show();return;}
  final AlertDialog box=new AlertDialog.Builder(this,getResources().getIdentifier("BlueDialog","style",getPackageName())).setTitle(j.id!=null?"Tap the same tag again":"Scan NFC tag")
   .setMessage(j.id!=null?"Keep the sticker still until the read-back check finishes.":"Hold one sticker against the back of your phone. This scan is read-only.")
   .setNegativeButton("Cancel",null).create();
  waiting=box;
  box.setOnDismissListener(d->{if(waiting==box){waiting=null;disable();}});
  box.show();
  try{adapter.enableReaderMode(this,t->{
    if(waiting!=box||!busy.compareAndSet(false,true))return;
    runOnUiThread(()->{if(waiting==box){box.setCancelable(false);box.getButton(-2).setEnabled(false);box.setMessage("Keep the sticker still…");}});
    Runnable done;
    try{done=process(t,j,box);}catch(Exception ex){
     String why=ex.getMessage();String detail=(why==null?"Connection lost.":why)+(j.id==null?"\n\nNo write requested.":"\n\nRead the tag again. If a write was interrupted, use Restore backup with the same sticker.");
     done=()->message("Scan incomplete",detail);
    }
    final Runnable action=done;
    runOnUiThread(()->{busy.set(false);if(waiting!=box)return;waiting=null;disable();box.dismiss();if(resumed)action.run();});
   },NfcAdapter.FLAG_READER_NFC_A|NfcAdapter.FLAG_READER_SKIP_NDEF_CHECK,null);
  }catch(Exception ex){box.dismiss();message("NFC unavailable","Check NFC settings and try again.");}
 }
 private Runnable process(Tag tag,Job j,AlertDialog box)throws Exception{
  final String uid=Card.hex(tag.getId());
  Card.require(uid.length()==14,"Expected a seven-byte NFC ID.");
  if(j.id!=null)Card.require(uid.equals(j.id),"Different tag detected. No write attempted.");
  SharedPreferences prefs=getSharedPreferences("backups",MODE_PRIVATE);
  try(NfcA n=NfcA.get(tag)){
   Card.require(n!=null,"NFC-A required.");n.connect();n.setTimeout(1300);
   Card.Radio r=n::transceive;Card.Chip chip=Card.identify(r);
   Card.require(j.chip==null||j.chip==chip,"Tag type changed. Start again.");
   j.chip=chip;
   String status;
   try{status=Card.protection(r,chip);}catch(java.io.IOException err){status="Protection status unavailable. Check the tag or try a blank sticker.";}
   final String note=status;
   if(note!=null&&!j.mode.equals("read")&&!j.mode.equals("verify"))return ()->message(chip+" · Write blocked",note);

   byte[] current;
   try{current=Card.profile(r);}catch(java.io.IOException err){
    if(note!=null)return ()->message(chip+" · Unable to read",note);
    throw err;
   }
   final String info=Card.describe(current)+"\n\n"+chip+" · "+uid;
   if(j.mode.equals("read")){
    StringBuilder raw=new StringBuilder();
    for(int i=0;i<9;i++)raw.append("\n").append(16+i).append("    ").append(Card.hex(Arrays.copyOfRange(current,i*4,i*4+4)));
    return ()->message("Tag details",info+"\n"+(note==null?"No lock flags detected":note)+"\n\nFilament pages"+raw);
   }
   if(j.mode.equals("verify")){
    boolean match=Card.same(current,j.target);
    return ()->message(match?"Profile matches":"Profile differs",info+"\n\nSelected · "+j.label+"\n"+Card.describe(j.target));
   }
   boolean restore=j.mode.equals("restore");
   String backup=prefs.getString(uid,null);
   if(restore){
    Card.require(backup!=null,"No local backup for this tag.");
    j.target=Card.bytes(backup);
   }
   Card.writable(r,chip,current,restore);
   if(Arrays.equals(current,j.target))return ()->message("Already matches",info+"\n\nNo changes made.");
   if(j.id==null){
    j.id=uid;j.prior=current;
    return ()->new AlertDialog.Builder(this,getResources().getIdentifier("BlueDialog","style",getPackageName())).setTitle(restore?"Restore saved pages?":"Write this profile?")
     .setMessage("Current · "+info+"\n\n"+(restore?"Backup":j.label)+"\n"+Card.describe(j.target)+"\n\nRemove the tag. Confirm, then tap it again. Only pages 16–24 will change."+(restore?"":" The current pages replace the previous local backup."))
     .setNegativeButton("Cancel",null).setPositiveButton(restore?"Restore":"Write",(d,i)->listen(j)).show();
   }
   Card.require(Arrays.equals(j.prior,current),"Tag contents changed. Start again.");
   Card.require(waiting==box,"Scan canceled.");
   if(!restore)Card.require(prefs.edit().putString(uid,Card.hex(current)).commit(),"Backup failed. Write canceled.");
   Card.write(r,current,j.target);
   return ()->message(restore?"Restored and verified":"Written and verified",Card.describe(j.target)+"\n\nAll nine pages match. Check the material and color on CANVAS before printing.");
  }
 }
}
