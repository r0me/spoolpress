package app.spoolpress;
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
  web=new WebView(this);
  web.setOnApplyWindowInsetsListener((v,i)->{
   v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;
  });
  setContentView(web);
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
  @JavascriptInterface public void help(){runOnUiThread(()->message("Spoolpress · Android 0.3",
   "Enable NFC, unlock your phone and hold one NTAG213 against its NFC antenna. Remove other cards.\n\nRead tag shows the CANVAS fields and raw spool pages. Select a color and check the nozzle range and net weight against the label. Write tag scans first, asks for confirmation, then requires a second tap of the same sticker. Keep it still until verified.\n\nVerify compares the selected profile without checking the date. Restore backup returns the last saved filament area for this tag. Backups are local and removed if you clear storage or uninstall.\n\nCheck the printer’s material and color before confirming the CANVAS slot. This experimental format may show ELEGOO or a generic material. Multicolor uses one RGB value.\n\nCatalog from Open Filament Database. Layout based on community observations from Savion and DnG-Crafts.\n\n"+license()));}
 }
 private String license(){
  try(java.io.InputStream in=getAssets().open("license.txt");java.util.Scanner s=new java.util.Scanner(in,"UTF-8")){return s.useDelimiter("\\A").next();}catch(Exception e){return "MIT license bundled in assets/license.txt";}
 }
 protected void onResume(){super.onResume();resumed=true;}
 protected void onPause(){resumed=false;if(waiting!=null)waiting.dismiss();disable();super.onPause();}
 protected void onDestroy(){web.removeJavascriptInterface("Phone");web.destroy();super.onDestroy();}
 private void disable(){if(adapter!=null)try{adapter.disableReaderMode(this);}catch(Exception ignored){}}
 private void message(String title,String body){
  if(resumed)new AlertDialog.Builder(this).setTitle(title).setMessage(body).setPositiveButton("Done",null).show();
 }
 private static final class Job{
  String mode,label,id;byte[] target,prior;
  Job(String m,byte[] p,String l){mode=m;target=p;label=l;}
 }
 private void start(String m,byte[] p,String l){listen(new Job(m,p,l));}
 private void listen(Job j){
  if(!resumed||waiting!=null||busy.get())return;
  if(adapter==null){message("No NFC reader","This device needs NFC hardware.");return;}
  if(!adapter.isEnabled()){new AlertDialog.Builder(this).setTitle("Turn on NFC").setMessage("Enable NFC in Android settings, then try again.").setPositiveButton("Settings",(d,i)->startActivity(new Intent(android.provider.Settings.ACTION_NFC_SETTINGS))).setNegativeButton("Close",null).show();return;}
  final AlertDialog box=new AlertDialog.Builder(this).setTitle(j.id!=null?"Tap the same tag again":"Scan NTAG213")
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
  Card.require(uid.length()==14,"Expected a seven-byte NTAG213 ID.");
  if(j.id!=null)Card.require(uid.equals(j.id),"Different tag detected. No write attempted.");
  SharedPreferences prefs=getSharedPreferences("backups",MODE_PRIVATE);
  try(NfcA n=NfcA.get(tag)){
   Card.require(n!=null,"NFC-A required.");n.connect();n.setTimeout(1300);
   Card.Radio r=n::transceive;Card.identify(r);
   byte[] current=Card.profile(r);
   final String info=Card.describe(current)+"\n\nNTAG213 · "+uid;
   if(j.mode.equals("read")){
    StringBuilder raw=new StringBuilder();
    for(int i=0;i<9;i++)raw.append("\n").append(16+i).append("    ").append(Card.hex(Arrays.copyOfRange(current,i*4,i*4+4)));
    return ()->message("Tag details",info+"\n\nFilament pages"+raw);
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
   Card.writable(r,current,restore);
   if(Arrays.equals(current,j.target))return ()->message("Already matches",info+"\n\nNo changes made.");
   if(j.id==null){
    j.id=uid;j.prior=current;
    return ()->new AlertDialog.Builder(this).setTitle(restore?"Restore saved pages?":"Write this profile?")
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
