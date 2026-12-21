package cn.zhengkao.app;

import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // 关闭 WebView 远程调试（release 包不允许电脑端 chrome://inspect 注入 / 读取）
        WebView.setWebContentsDebuggingEnabled(false);
    }
}
