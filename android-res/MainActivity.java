package com.esteban.training;

import android.view.View;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private boolean backHooked = false;

    @Override
    public void onStart() {
        super.onStart();
        WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web != null) {
            // no rubber-band / glow when scrolling past the end of a page
            web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        }
        if (!backHooked) {
            backHooked = true;
            // Back = browser back. Only leaves the app from the home screen (/today).
            getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    final WebView w = getBridge() != null ? getBridge().getWebView() : null;
                    if (w == null) { moveTaskToBack(true); return; }
                    String js = "(function(){try{var p=location.pathname;"
                        + "if(p==='/'||p==='/today'||p==='/today/')return 'exit';"
                        + "if(history.length>1){history.back();return 'back';}"
                        + "location.href='/today';return 'home';}catch(e){return 'exit';}})()";
                    w.evaluateJavascript(js, value -> {
                        if (value == null || value.contains("exit")) moveTaskToBack(true);
                    });
                }
            });
        }
    }
}
