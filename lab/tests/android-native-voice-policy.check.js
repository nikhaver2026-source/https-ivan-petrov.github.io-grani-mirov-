"use strict";
/* Compile and run the actual Java queue and voice policy with stub Android TTS.
   This is not an APK compile or device test. Run with a JDK >= 21. */
const {execFileSync}=require("node:child_process");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict");
const src=fs.readFileSync(path.join(__dirname,"../android/app/src/main/java/io/github/granimirov/lab/MainActivity.java"),"utf8");
function take(start,end){
  const a=src.indexOf(start),b=src.indexOf(end,a+1);
  assert.ok(a>=0&&b>a);
  return src.slice(a,b);
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"lab-android-voice-"));
try{
  const source=`import java.util.*;
class NativeVoiceCheck {
  @interface JavascriptInterface {}
  record Voice(String getName, Locale getLocale, Set<String> getFeatures) {
    boolean isNetworkConnectionRequired(){ return false; }
  }
  static class Bundle { void putFloat(String key,float v){} }
  static class Handler { void post(Runnable r){r.run();} void postDelayed(Runnable r,long ms){} }
  static class TextToSpeech {
    static final int LANG_AVAILABLE=0, SUCCESS=0, QUEUE_FLUSH=0;
    static class Engine { static final String KEY_PARAM_VOLUME="volume", KEY_FEATURE_NOT_INSTALLED="missing"; }
    final LinkedHashSet<Voice> voices;
    Voice current;
    int changes, stopped;
    final List<String> calls=new ArrayList<>();
    TextToSpeech(Voice... voices){ this.voices=new LinkedHashSet<>(List.of(voices)); current=voices[0]; }
    Set<Voice> getVoices(){return voices;}
    Voice getVoice(){return current;}
    int setVoice(Voice v){changes++;current=v;return SUCCESS;}
    Voice resolve(Locale l){return voices.stream().filter(v->v.getLocale().getLanguage().equals(l.getLanguage())).findFirst().orElse(null);}
    int isLanguageAvailable(Locale l){return resolve(l)==null?-2:LANG_AVAILABLE;}
    int setLanguage(Locale l){Voice v=resolve(l);return v==null?-2:setVoice(v);}
    int speak(String text,int mode,Bundle p,String id){calls.add(id+"|"+current.getName()+"|"+text);return SUCCESS;}
    void setSpeechRate(float v){}
    void stop(){stopped++;}
    void playSilentUtterance(int ms,int mode,String id){stop();}
  }
  TextToSpeech tts,speaker;
  Map<String,TextToSpeech> others=new HashMap<>();
  String state="init",wantVoice;
  Handler main=new Handler();
  List<String> callbacks=new ArrayList<>();
  void callJs(String kind,String id){callbacks.add(kind+"|"+id);}
`+take("    private SpeechRequest pendingSpeech;","    /* инструмент")+
take("    private void finishSpeechInit(","    private class Bridge")+
"    private class Bridge {\n"+take("        @JavascriptInterface\n        public void speak(","        @JavascriptInterface\n        public String status()")+`
  }
  static Voice voice(String name,String tag,String... features){return new Voice(name,Locale.forLanguageTag(tag),Set.of(features));}
  static void eq(Object got,Object expected){if(!Objects.equals(got,expected))throw new AssertionError(got+" != "+expected);}
  public static void main(String[] args){
    Voice ru=voice("ru-pick","ru-RU"),en=voice("en","en-US"),uk=voice("uk","uk-UA");
    Voice tw=voice("tw","zh-Hant-TW"),cn=voice("cn","zh-Hans-CN");
    NativeVoiceCheck test=new NativeVoiceCheck();
    test.tts=new TextToSpeech(ru,en,tw,cn);
    TextToSpeech second=new TextToSpeech(uk);
    test.others.put("secondary",second);
    test.wantVoice="ru-pick";
    Bridge b=test.new Bridge();
    b.speakLocale("stale",1,1,"a","uk-UA");
    b.stop();
    b.speakLocale("choose a language",1,1,"b","en-GB");
    test.finishSpeechInit(true);
    eq(test.tts.calls,List.of("b|en|choose a language"));
    b.speakLocale("крапки",1,1,"c","uk-UA");
    eq(second.calls,List.of("c|uk|крапки"));
    b.speakLocale("简体中文",1,1,"d","zh-CN");
    eq(test.tts.calls.getLast(),"d|cn|简体中文");
    eq(second.stopped,1);
    b.speakLocale("домой",1,1,"e","ru-RU");
    eq(test.tts.calls.getLast(),"e|ru-pick|домой");
    int setCalls=test.tts.changes;
    b.speakLocale("снова",1,1,"f","ru-RU");
    eq(test.tts.changes,setCalls);

    NativeVoiceCheck missing=new NativeVoiceCheck();
    missing.tts=new TextToSpeech(ru,voice("absent","uk-UA","missing"));
    missing.finishSpeechInit(true);
    Bridge m=missing.new Bridge();
    m.speakLocale("do not read with the wrong voice",1,1,"g","uk-UA");
    if(!missing.tts.calls.getLast().startsWith("g|ru-pick|Голос"))throw new AssertionError(missing.tts.calls);
    m.speakLocale("next",1,1,"h","uk-UA");
    eq(missing.tts.calls.size(),1);
    eq(missing.callbacks,List.of("LabTTSLocaleMissing|g","LabTTSLocaleMissing|h","LabTTSDone|h"));
    m.speakLocale("домой",1,1,"i","ru-RU");
    eq(missing.tts.calls.getLast(),"i|ru-pick|домой");

    NativeVoiceCheck failed=new NativeVoiceCheck();
    failed.new Bridge().speakLocale("queued",1,1,"j","en-GB");
    failed.finishSpeechInit(false);
    eq(failed.callbacks,List.of("LabTTSError|j"));
    System.out.println("OK Java startup queue, stale cancellation, selected voice restore, locale matching and missing voice notice");
  }
}
`;
  const java=path.join(tmp,"NativeVoiceCheck.java");
  fs.writeFileSync(java,source);
  execFileSync("java",[java],{stdio:"inherit"});
} finally{fs.rmSync(tmp,{force:true,recursive:true});}
