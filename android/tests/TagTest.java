package app.spoolpress;
import java.io.*;
import java.util.*;
public class TagTest {
 static byte[] mem=new byte[180];
 static boolean fail,ignore;
 static Card.Radio radio=cmd->{
  if(cmd[0]==96)return new byte[]{0,4,4,2,1,0,15,3};
  int p=cmd[1]&255;
  if(cmd[0]==48)return Arrays.copyOfRange(mem,p*4,p*4+16);
  if(cmd[0]!=(byte)162||p<16||p>24||cmd.length!=6)throw new AssertionError();
  if(fail&&p==20)throw new IOException("Disconnected");
  if(!ignore)System.arraycopy(cmd,2,mem,p*4,4);return new byte[]{10};
 };
 interface Action{void run()throws IOException;}
 static void reject(Action f)throws Exception{try{f.run();throw new AssertionError("Missing rejection");}catch(IOException expected){}}
 public static void main(String[] args)throws Exception{
  mem[167]=-1;mem[16]=3;mem[18]=-2;
  byte[] blank=Card.profile(radio);
  Card.identify(radio);reject(()->Card.identify(c->new byte[8]));
  for(int i:new int[]{10,15,160,167}){byte was=mem[i];mem[i]=1;reject(()->Card.writable(radio,blank,false));mem[i]=was;}
  mem[17]=70;reject(()->Card.writable(radio,blank,false));mem[17]=0;
  byte[] unknown=new byte[36];unknown[0]=55;reject(()->Card.writable(radio,unknown,false));
  byte[] p=Card.bytes("36EEEEEEEE0000000080766500010000C62828FF00CD00E10000000000AF03E82612C800");
  fail=true;reject(()->Card.write(radio,blank,p));fail=false;
  Card.writable(radio,Card.profile(radio),true);Card.write(radio,Card.profile(radio),blank);
  ignore=true;reject(()->Card.write(radio,blank,p));ignore=false;
  Card.write(radio,blank,p);if(!Card.describe(Card.profile(radio)).contains("PLA+  ·  #C62828"))throw new AssertionError();
  Card.write(radio,p,blank);
  Scanner sc=new Scanner(System.in);int count=0;
  while(sc.hasNextLine()){byte[] v=Card.bytes(sc.nextLine());Card.writable(radio,blank,false);Card.write(radio,blank,v);Card.writable(radio,v,false);Card.write(radio,v,blank);count++;}
  System.out.println("Passed fault checks and "+count+" profile round trips");
 }
}
