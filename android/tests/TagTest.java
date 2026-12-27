package com.r0men.spoolpress;
import java.io.*;
import java.util.*;
public class TagTest {
 static byte[] mem; static int version;
 static boolean fail,ignore;
 static Card.Radio radio=cmd->{
  if(cmd[0]==96)return new byte[]{0,4,4,2,1,0,(byte)version,3};
  int p=cmd[1]&255;
  if(cmd[0]==48)return Arrays.copyOfRange(mem,p*4,p*4+16);
  if(cmd[0]!=(byte)162||p<16||p>24||cmd.length!=6)throw new AssertionError();
  if(fail&&p==20)throw new IOException("Disconnected");
  if(!ignore)System.arraycopy(cmd,2,mem,p*4,4);return new byte[]{10};
 };
 interface Action{void run()throws IOException;}
 static void reject(Action f)throws Exception{try{f.run();throw new AssertionError("Missing rejection");}catch(IOException expected){}}
 public static void main(String[] args)throws Exception{
  List<String> profiles=new ArrayList<>();
  Scanner input=new Scanner(System.in);while(input.hasNextLine())profiles.add(input.nextLine());input.close();
  if(profiles.size()!=174)throw new AssertionError();
  for(int n=0;n<3;n++){
  version=new int[]{15,17,19}[n];int lock=new int[]{40,130,226}[n];
  mem=new byte[(lock+5)*4];int base=lock*4;
  mem[base+7]=-1;mem[16]=3;mem[18]=-2;
  byte[] blank=Card.profile(radio);
  Card.Chip chip=Card.identify(radio);if(chip.lock!=lock)throw new AssertionError();reject(()->Card.identify(c->new byte[8]));
  for(int i:new int[]{10,11,15,base,base+1,base+2,base+7,base+8}){byte was=mem[i];mem[i]=(byte)(i==base+8?64:1);reject(()->Card.writable(radio,chip,blank,false));mem[i]=was;}
  mem[17]=70;reject(()->Card.writable(radio,chip,blank,false));mem[17]=0;
  byte[] unknown=new byte[36];unknown[0]=55;reject(()->Card.writable(radio,chip,unknown,false));
  byte[] p=Card.bytes("36EEEEEEEE0000000080766500010000C62828FF00CD00E10000000000AF03E82612C800");
  fail=true;reject(()->Card.write(radio,blank,p));fail=false;
  Card.writable(radio,chip,Card.profile(radio),true);Card.write(radio,Card.profile(radio),blank);
  ignore=true;reject(()->Card.write(radio,blank,p));ignore=false;
  Card.write(radio,blank,p);if(!Card.describe(Card.profile(radio)).contains("PLA+  ·  #C62828"))throw new AssertionError();
  Card.write(radio,p,blank);
  int count=0;
  for(String profile:profiles){byte[] v=Card.bytes(profile);Card.writable(radio,chip,blank,false);Card.write(radio,blank,v);Card.writable(radio,chip,v,false);Card.write(radio,v,blank);count++;}
  System.out.println(chip+" passed fault checks and "+count+" profile round trips");
  }
 }
}
