package com.r0men.spoolpress;
import java.util.*;
import java.io.IOException;

final class Card {
 interface Radio {byte[] send(byte[] cmd) throws IOException;}
 static String hex(byte[] b){
  StringBuilder s=new StringBuilder();
  for(byte v:b)s.append(String.format(Locale.US,"%02X",v&255));return s.toString();
 }
 static byte[] bytes(String s){
  if(s==null||!s.matches("[0-9A-F]{72}"))throw new IllegalArgumentException("Invalid profile");
  byte[] b=new byte[36];for(int i=0;i<36;i++)b[i]=(byte)Integer.parseInt(s.substring(i*2,i*2+2),16);return b;
 }
 static int word(byte[] b,int n){return (b[n]&255)*256+(b[n+1]&255);}
 static String material(byte[] b){
  String code=hex(b).substring(16,24);
  int v=word(b,12);
  if(code.equals("00807665")){
   String[] names={"PLA","PLA+","PLA Pro","Silk PLA","PLA-CF","PLA Carbon","PLA Matte","Fluorescent PLA","Wood PLA","PLA Basic","Rapid PLA+","Marble PLA","Galaxy PLA"};
   return v<names.length?names[v]:"PLA variant "+v;
  }
  if(code.equals("80698471"))return "PETG";
  if(code.equals("00656683"))return "ABS";
  if(code.equals("00658365"))return "ASA";
  return "Material "+code;
 }
 static String describe(byte[] b){
  String h=hex(b);
  if(h.matches("0+"))return "Empty filament area";
  if(!h.startsWith("36EEEEEEEE"))return "Unrecognized filament area";
  return material(b)+"  ·  #"+h.substring(32,38)+"\n"+word(b,20)+"–"+word(b,22)+" °C  ·  "+word(b,28)/100.0+" mm  ·  "+word(b,30)+" g";
 }
 static void require(boolean ok,String why)throws IOException{if(!ok)throw new IOException(why);}
 static byte[] read(Radio r,int page)throws IOException{
  byte[] data=r.send(new byte[]{0x30,(byte)page});
  require(data!=null&&data.length==16,"Incomplete read. Hold the sticker still.");return data;
 }
 enum Chip {
  NTAG213(15,40),NTAG215(17,130),NTAG216(19,226);
  final int size,lock;
  Chip(int size,int lock){this.size=size;this.lock=lock;}
 }
 static Chip identify(Radio r)throws IOException{
  byte[] id=r.send(new byte[]{0x60});
  if(id!=null&&id.length==8&&hex(id).matches("000404020100..03"))
   for(Chip c:Chip.values())if(id[6]==c.size)return c;
  throw new IOException("Unsupported chip. Use a standard NTAG213, NTAG215 or NTAG216.");
 }
 static String protection(Radio r,Chip chip)throws IOException{
  byte[] sys=read(r,0);
  if(sys[10]!=0||sys[11]!=0||(sys[15]&15)!=0)return "Locked or restricted. Previously programmed amiibo stickers are usually locked. Use a fresh sticker.";
  byte[] cfg=read(r,chip.lock);
  if(cfg[0]!=0||cfg[1]!=0||cfg[2]!=0)return "Dynamic lock bits set. Use a fresh sticker.";
  if((cfg[7]&255)!=255||(cfg[8]&64)!=0)return "Password or configuration protection detected. Use a fresh sticker.";
  return null;
 }
 static byte[] profile(Radio r)throws IOException{
  byte[] p=new byte[36];for(int i=0;i<3;i++)System.arraycopy(read(r,16+i*4),0,p,i*16,i==2?4:16);return p;
 }
 static boolean same(byte[] x,byte[] y){return Arrays.equals(Arrays.copyOf(x,32),Arrays.copyOf(y,32));}
 static void writable(Radio r,Chip chip,byte[] old,boolean recovering)throws IOException{
  String problem=protection(r,chip);
  require(problem==null,problem);
  String prev=hex(old);
  require(recovering||prev.matches("0+")||prev.startsWith("36EEEEEEEE"),"Unrecognized data in filament pages. Use a blank sticker.");
  // A long NDEF message could otherwise be overwritten. Only allow empty or short terminated TLVs.
  byte[] area=new byte[48];for(int i=0;i<3;i++)System.arraycopy(read(r,4+i*4),0,area,i*16,16);
  for(int i=0;i<48;){
   int type=area[i++]&255;if(type==254)return;if(type==0)continue;
   require((type==1||type==2||type==3)&&i<48,"Unknown tag contents. Use a blank sticker.");
   int len=area[i++]&255;require(len<255&&i+len<48,"NFC data extends into spool memory.");
   i+=len;
  }
 }
 static void write(Radio r,byte[] old,byte[] next)throws IOException{
  require(next.length==36&&old.length==36,"Wrong profile length");
  // Only pages 16..24. Commit the header last for a fresh spool.
  for(int i=8;i>=0;i--){
   byte[] a=new byte[6];a[0]=(byte)0xA2;a[1]=(byte)(16+i);
   System.arraycopy(next,i*4,a,2,4);
   if(Arrays.equals(Arrays.copyOfRange(old,i*4,i*4+4),Arrays.copyOfRange(next,i*4,i*4+4)))continue;
   byte[] ack=r.send(a);require(ack!=null&&ack.length==1&&ack[0]==10,"Write not acknowledged.");
  }
  require(Arrays.equals(next,profile(r)),"Read-back mismatch.");
 }
}
