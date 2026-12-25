package com.bobothemomo.unipazar;

import android.content.res.Configuration;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /** Coming back from the camera resets the colour behind the system bars, so it is put back here. */
    private void paintBehindBars() {
        getWindow().getDecorView().setBackgroundResource(R.drawable.window_background);
    }

    @Override
    public void onResume() {
        super.onResume();
        paintBehindBars();
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        paintBehindBars();
    }
}
