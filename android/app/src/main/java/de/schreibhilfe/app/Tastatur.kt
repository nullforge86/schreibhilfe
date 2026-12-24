package de.schreibhilfe.app

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.inputmethodservice.InputMethodService
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.text.InputType
import android.view.HapticFeedbackConstants
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.ExtractedTextRequest
import android.view.inputmethod.InputConnection
import android.view.inputmethod.InputMethodManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.text.BreakIterator

/**
 * Die Schreibhilfe als Tastatur.
 *
 * Gezeichnet wird sie von tastatur.html — aus derselben Quelle wie die App,
 * mit derselben Prüfung und demselben Gedächtnis. Diese Klasse reicht nur das
 * Textfeld der fremden App durch.
 *
 * Alles, was das Textfeld anfasst, läuft auf dem eigenen Faden [schreiber].
 * Wird in der Schreibhilfe selbst getippt, gehören Tastatur und Feld zum selben
 * Prozess: Wer dort auf dem Hauptfaden auf Text wartet, wartet auf sich selbst.
 *
 * Aus Passwortfeldern geht nichts an die Webseite.
 */
class Tastatur : InputMethodService() {

    /** Was im Feld steht und wo es dort beginnt. */
    private class Stand(val text: String, val beginn: Int, val von: Int, val bis: Int, val ganz: Boolean)

    private val haupt = Handler(Looper.getMainLooper())
    private lateinit var faden: HandlerThread
    private lateinit var schreiber: Handler

    private var webView: WebView? = null
    private var vorleser: Vorleser? = null
    private var seiteFertig = false

    @Volatile private var geheim = true
    @Volatile private var feldInfo: EditorInfo? = null

    override fun onCreate() {
        super.onCreate()
        faden = HandlerThread("tastatur").apply { start() }
        schreiber = Handler(faden.looper)
    }

    override fun onDestroy() {
        raeumeAuf()
        faden.quitSafely()
        super.onDestroy()
    }

    /** Quer deckt Android sonst die ganze App mit einem eigenen Schreibfeld zu. */
    override fun onEvaluateFullscreenMode() = false

    override fun onCreateInputView(): View {
        val sicht = webView ?: baueWebView().also { webView = it }
        (sicht.parent as? ViewGroup)?.removeView(sicht)
        val masse = resources.displayMetrics
        val hoehe = minOf((HOEHE_DP * masse.density).toInt(), (masse.heightPixels * 0.6).toInt())
        return FrameLayout(this).apply {
            addView(sicht, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, hoehe))
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun baueWebView(): WebView {
        val lader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
        val sicht = WebView(this)
        seiteFertig = false
        sicht.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            textZoom = 100                              // die Höhe steht fest
            cacheMode = WebSettings.LOAD_NO_CACHE       // nach einem Update nie die alte Seite
        }
        sicht.setBackgroundColor(Color.TRANSPARENT)
        sicht.isVerticalScrollBarEnabled = false
        sicht.addJavascriptInterface(Bruecke(), "AndroidTastatur")
        vorleser = Vorleser(this, sicht).also { sicht.addJavascriptInterface(it, "AndroidStimme") }
        sicht.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView, request: WebResourceRequest
            ): WebResourceResponse? = lader.shouldInterceptRequest(request.url)

            /* Die Tastatur ist eine einzige Seite. Woandershin geht es nie. */
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = true

            override fun onPageFinished(view: WebView, url: String) {
                seiteFertig = true
                meldeFeld(true)
                meldeZeiger()
            }

            /* Räumt Android den Anzeigeprozess weg, stürzte sonst die Tastatur ab. */
            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                raeumeAuf()
                haupt.post { setInputView(onCreateInputView()) }
                return true
            }
        }
        sicht.loadUrl("https://appassets.androidplatform.net/assets/www/tastatur.html")
        return sicht
    }

    private fun raeumeAuf() {
        vorleser?.beenden()
        vorleser = null
        webView?.let {
            (it.parent as? ViewGroup)?.removeView(it)
            it.destroy()
        }
        webView = null
        seiteFertig = false
    }

    // --- Was Android meldet -------------------------------------------------

    override fun onStartInput(info: EditorInfo?, restarting: Boolean) {
        super.onStartInput(info, restarting)
        feldInfo = info
        geheim = istGeheim(info)
    }

    override fun onStartInputView(info: EditorInfo?, restarting: Boolean) {
        super.onStartInputView(info, restarting)
        feldInfo = info
        geheim = istGeheim(info)
        window?.window?.navigationBarColor = Color.parseColor(if (istDunkel()) "#1C1E22" else "#E8EBEF")
        meldeFeld(!restarting)
        meldeZeiger()
    }

    override fun onFinishInputView(finishingInput: Boolean) {
        super.onFinishInputView(finishingInput)
        ereignis("zugeklappt", null)
    }

    override fun onUpdateSelection(
        altVon: Int, altBis: Int, von: Int, bis: Int, entwurfVon: Int, entwurfBis: Int
    ) {
        super.onUpdateSelection(altVon, altBis, von, bis, entwurfVon, entwurfBis)
        meldeZeiger()
    }

    private fun istDunkel() =
        resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES

    private fun istGeheim(info: EditorInfo?): Boolean {
        val typ = info?.inputType ?: return true
        val art = typ and InputType.TYPE_MASK_VARIATION
        return when (typ and InputType.TYPE_MASK_CLASS) {
            InputType.TYPE_CLASS_TEXT -> art == InputType.TYPE_TEXT_VARIATION_PASSWORD ||
                art == InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD ||
                art == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD
            InputType.TYPE_CLASS_NUMBER -> art == InputType.TYPE_NUMBER_VARIATION_PASSWORD
            else -> false
        }
    }

    private fun art(info: EditorInfo?): String {
        val typ = info?.inputType ?: return "text"
        return when (typ and InputType.TYPE_MASK_CLASS) {
            InputType.TYPE_CLASS_NUMBER, InputType.TYPE_CLASS_PHONE, InputType.TYPE_CLASS_DATETIME -> "zahl"
            InputType.TYPE_CLASS_TEXT -> when (typ and InputType.TYPE_MASK_VARIATION) {
                InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS,
                InputType.TYPE_TEXT_VARIATION_WEB_EMAIL_ADDRESS -> "mail"
                InputType.TYPE_TEXT_VARIATION_URI -> "url"
                else -> "text"
            }
            else -> "text"
        }
    }

    private fun aktion(info: EditorInfo?): String {
        val wunsch = info?.imeOptions ?: return "zeile"
        if (wunsch and EditorInfo.IME_FLAG_NO_ENTER_ACTION != 0) return "zeile"
        return when (wunsch and EditorInfo.IME_MASK_ACTION) {
            EditorInfo.IME_ACTION_SEND -> "senden"
            EditorInfo.IME_ACTION_SEARCH -> "suchen"
            EditorInfo.IME_ACTION_NEXT -> "weiter"
            EditorInfo.IME_ACTION_GO -> "los"
            EditorInfo.IME_ACTION_DONE -> "fertig"
            else -> "zeile"
        }
    }

    private fun meldeFeld(neu: Boolean) {
        val info = feldInfo
        val privat = (info?.imeOptions ?: 0) and EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING != 0
        ereignis("feld", JSONObject()
            .put("geheim", geheim)
            .put("art", art(info))
            .put("aktion", aktion(info))
            .put("dunkel", istDunkel())
            .put("merken", !geheim && !privat)
            .put("neu", neu))
    }

    /** Nur das Stück um den Zeiger, für Wortvorschläge und den Satzanfang. */
    private val zeigerLesen = Runnable {
        val ic = currentInputConnection ?: return@Runnable
        val meldung = JSONObject().put("davor", "").put("danach", "").put("gross", false)
        if (!geheim) {
            meldung.put("davor", ic.getTextBeforeCursor(60, 0)?.toString().orEmpty())
            meldung.put("danach", ic.getTextAfterCursor(1, 0)?.toString().orEmpty())
            meldung.put("gross", ic.getCursorCapsMode(feldInfo?.inputType ?: 0) != 0)
        }
        ereignis("zeiger", meldung)
    }

    private fun meldeZeiger() {
        schreiber.removeCallbacks(zeigerLesen)
        schreiber.post(zeigerLesen)
    }

    private fun ereignis(name: String, inhalt: JSONObject?) {
        haupt.post {
            if (seiteFertig) webView?.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent(${JSONObject.quote(name)},{detail:${inhalt ?: "null"}}));", null)
        }
    }

    private fun antworte(nr: Int, wert: String) {
        haupt.post { webView?.evaluateJavascript("window.__tastaturAntwort($nr,$wert);", null) }
    }

    // --- Das Textfeld -------------------------------------------------------

    private fun imFeld(tu: (InputConnection) -> Unit) {
        schreiber.post {
            currentInputConnection?.let(tu)
            meldeZeiger()
        }
    }

    private fun lies(ic: InputConnection): Stand? {
        val auszug = ic.getExtractedText(ExtractedTextRequest().apply { hintMaxChars = GRENZE }, 0)
        val davor = ic.getTextBeforeCursor(GRENZE, 0)?.toString()
        val danach = ic.getTextAfterCursor(GRENZE, 0)?.toString()
        val markiert = ic.getSelectedText(0)?.toString().orEmpty()

        /* Manche Apps geben im Auszug nur den sichtbaren Teil her. Dann ist das
           Stück um den Zeiger länger, und das zählt. */
        if (auszug?.text != null) {
            val text = auszug.text.toString()
            val von = auszug.startOffset + minOf(auszug.selectionStart, auszug.selectionEnd)
            val bis = auszug.startOffset + maxOf(auszug.selectionStart, auszug.selectionEnd)
            val rundum = if (davor != null && danach != null) davor + markiert + danach else ""
            if (rundum.length > text.length && von >= davor!!.length) {
                val beginn = von - davor.length
                return Stand(rundum, beginn, von, bis, beginn == 0 && danach!!.length < GRENZE)
            }
            return Stand(text, auszug.startOffset, von, bis, auszug.startOffset == 0 && text.length < GRENZE)
        }
        /* Ohne Auszug ist nicht bekannt, wo der Zeiger steht. Reicht der Text
           davor nicht an die Grenze, beginnt er am Anfang des Feldes. */
        if (davor == null || danach == null || davor.length >= GRENZE) return null
        return Stand(davor + markiert + danach, 0, davor.length, davor.length + markiert.length,
            danach.length < GRENZE)
    }

    /**
     * Tauscht [von]..[bis] aus — nur, wenn dort noch [alt] steht und die App die
     * Markierung wirklich setzt. Sonst landete der neue Text mitten im alten.
     */
    private fun ersetze(ic: InputConnection, von: Int, bis: Int, alt: String, neu: String): Boolean {
        ic.finishComposingText()
        val stand = lies(ic) ?: return false
        if (von < 0 || bis > stand.text.length || von > bis) return false
        if (stand.text.substring(von, bis) != alt) return false

        val a = stand.beginn + von
        val b = stand.beginn + bis
        ic.setSelection(a, b)
        val jetzt = lies(ic)
        if (jetzt == null || jetzt.von != a || jetzt.bis != b) {
            ic.setSelection(stand.von, stand.bis)
            return false
        }
        ic.commitText(neu, 1)
        val zeiger = when {
            stand.bis <= a -> stand.bis
            stand.bis >= b -> stand.bis + neu.length - alt.length
            else -> a + neu.length
        }
        ic.setSelection(zeiger, zeiger)
        return true
    }

    private fun taste(ic: InputConnection, code: Int) {
        ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, code))
        ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_UP, code))
    }

    /** Ein ganzes Zeichen, auch wenn es wie ein Emoji aus mehreren Teilen besteht. */
    private fun loescheZeichen(ic: InputConnection) {
        if (geheim) { taste(ic, KeyEvent.KEYCODE_DEL); return }
        if (!ic.getSelectedText(0).isNullOrEmpty()) { ic.commitText("", 1); return }
        val davor = ic.getTextBeforeCursor(32, 0)?.toString().orEmpty()
        if (davor.isEmpty()) { taste(ic, KeyEvent.KEYCODE_DEL); return }
        val grenzen = BreakIterator.getCharacterInstance().apply { setText(davor) }
        grenzen.last()
        val vorige = grenzen.previous().takeIf { it != BreakIterator.DONE } ?: (davor.length - 1)
        ic.deleteSurroundingText(davor.length - vorige, 0)
    }

    private fun spracheStarten(): Boolean {
        val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
        val wege = imm.enabledInputMethodList
            .filter { it.packageName != packageName }
            .flatMap { m ->
                imm.getEnabledInputMethodSubtypeList(m, true)
                    .filter { it.mode == "voice" }.map { m to it }
            }
        val (methode, sprache) = wege.firstOrNull { it.first.packageName == "com.google.android.tts" }
            ?: wege.firstOrNull() ?: return false
        return runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) switchInputMethod(methode.id, sprache)
            else switchInputMethod(methode.id)
        }.isSuccess
    }

    /**
     * Die Brücke für tastatur.js. Gerufen wird sie aus einem Faden der WebView;
     * Antworten gehen über __tastaturAntwort zurück.
     */
    inner class Bruecke {
        @JavascriptInterface
        fun tippe(text: String) = imFeld { it.commitText(text, 1) }

        @JavascriptInterface
        fun ersetzeDavor(anzahl: Int, text: String) = imFeld {
            it.beginBatchEdit()
            it.deleteSurroundingText(anzahl, 0)
            it.commitText(text, 1)
            it.endBatchEdit()
        }

        @JavascriptInterface
        fun loesche() = imFeld { loescheZeichen(it) }

        @JavascriptInterface
        fun enter() = imFeld { ic ->
            val info = feldInfo
            when {
                aktion(info) != "zeile" ->
                    ic.performEditorAction((info?.imeOptions ?: 0) and EditorInfo.IME_MASK_ACTION)
                info?.inputType == InputType.TYPE_NULL -> taste(ic, KeyEvent.KEYCODE_ENTER)
                else -> ic.commitText("\n", 1)
            }
        }

        @JavascriptInterface
        fun bewege(schritte: Int) = imFeld { ic ->
            val stand = if (geheim) null else lies(ic)
            if (stand == null) {
                val code = if (schritte < 0) KeyEvent.KEYCODE_DPAD_LEFT else KeyEvent.KEYCODE_DPAD_RIGHT
                repeat(kotlin.math.abs(schritte)) { taste(ic, code) }
            } else {
                var ziel = (stand.bis - stand.beginn + schritte).coerceIn(0, stand.text.length)
                // Nie zwischen die zwei Hälften eines Emojis.
                if (ziel in 1 until stand.text.length && stand.text[ziel].isLowSurrogate()) {
                    ziel += if (schritte < 0) -1 else 1
                }
                ic.setSelection(stand.beginn + ziel, stand.beginn + ziel)
            }
        }

        @JavascriptInterface
        fun lies(nr: Int) {
            schreiber.post {
                val ic = currentInputConnection
                val stand = if (geheim || ic == null) null else this@Tastatur.lies(ic)
                antworte(nr, stand?.let {
                    JSONObject().put("text", it.text).put("ganz", it.ganz).toString()
                } ?: "null")
            }
        }

        @JavascriptInterface
        fun ersetze(nr: Int, von: Int, bis: Int, alt: String, neu: String) {
            schreiber.post {
                val ic = currentInputConnection
                val ging = !geheim && ic != null && this@Tastatur.ersetze(ic, von, bis, alt, neu)
                antworte(nr, ging.toString())
                meldeZeiger()
            }
        }

        @JavascriptInterface
        fun einfuegen() = imFeld { it.performContextMenuAction(android.R.id.paste) }

        @JavascriptInterface
        fun summen() {
            haupt.post { webView?.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP) }
        }

        /** Zur Spracheingabe des Handys. Die Schreibhilfe selbst hört nie zu. */
        @JavascriptInterface
        fun spracheingabe(nr: Int) {
            haupt.post { antworte(nr, spracheStarten().toString()) }
        }

        @JavascriptInterface
        fun andere() {
            haupt.post {
                val zurueck = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && switchToPreviousInputMethod()
                if (!zurueck) {
                    (getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager).showInputMethodPicker()
                }
            }
        }

        @JavascriptInterface
        fun einstellungen() {
            haupt.post {
                requestHideSelf(0)
                startActivity(Intent(this@Tastatur, MainActivity::class.java)
                    .setAction(MainActivity.EINSTELLUNGEN)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            }
        }
    }

    private companion object {
        /** Wortzeile 36, Funktionen 48, vier Tastenreihen zu 52, Rand 4. */
        const val HOEHE_DP = 296
        const val GRENZE = 50_000
    }
}
