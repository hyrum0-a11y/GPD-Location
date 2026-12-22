package expo.modules.gnsscell

import android.annotation.SuppressLint
import android.content.Context
import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.location.GnssStatus
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.telephony.CellIdentityNr
import android.telephony.CellInfo
import android.telephony.CellInfoCdma
import android.telephony.CellInfoGsm
import android.telephony.CellInfoLte
import android.telephony.CellInfoNr
import android.telephony.CellInfoTdscdma
import android.telephony.CellInfoWcdma
import android.telephony.CellSignalStrengthNr
import android.telephony.TelephonyManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.concurrent.Executors

private const val NA = CellInfo.UNAVAILABLE
private fun Int.ok(): Int? = takeIf { it != NA && it != Int.MIN_VALUE }
private fun Long.ok(): Long? = takeIf { it != CellInfo.UNAVAILABLE_LONG && it != Long.MAX_VALUE }

/**
 * Streams two things to JavaScript:
 *  - "onGnss": every satellite the GNSS chip reports, plus the latest GPS fix.
 *  - "onCells": every cell (tower sector) the modem hears, refreshed every few seconds.
 * Each stream runs only while JS is listening to it.
 */
class GnssCellModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val main = Handler(Looper.getMainLooper())

  // ---- GNSS ----
  private var gnssCallback: GnssStatus.Callback? = null
  private var locationListener: LocationListener? = null
  private var lastSats: List<Map<String, Any?>> = emptyList()
  private var lastFix: Map<String, Any?>? = null
  private var ttffMs: Int? = null

  // ---- Compass ----
  private var headingListener: SensorEventListener? = null
  private var smoothSin = 0.0
  private var smoothCos = 1.0
  private var smoothed = false
  private var lastHeadingSent = Double.NaN
  private var lastHeadingAt = 0L
  private var headingAccuracy = -1

  // ---- Cells ----
  private val executor = Executors.newSingleThreadExecutor()
  private var cellPollMs = 3000L
  private var cellsRunning = false
  private val cellTick = object : Runnable {
    override fun run() {
      if (!cellsRunning) return
      refreshCells()
      main.postDelayed(this, cellPollMs)
    }
  }

  override fun definition() = ModuleDefinition {
    Name("GnssCell")
    Events("onGnss", "onCells", "onHeading")

    Function("isGpsEnabled") {
      lm().isProviderEnabled(LocationManager.GPS_PROVIDER)
    }

    // Magnetic declination (degrees, east positive) from Android's built-in World Magnetic Model.
    Function("declination") { lat: Double, lon: Double, altitudeM: Double ->
      GeomagneticField(lat.toFloat(), lon.toFloat(), altitudeM.toFloat(), System.currentTimeMillis()).declination.toDouble()
    }

    Function("setCellInterval") { ms: Int ->
      cellPollMs = ms.coerceAtLeast(1000).toLong()
    }

    OnStartObserving("onGnss") { main.post { startGnss() } }
    OnStopObserving("onGnss") { main.post { stopGnss() } }
    OnStartObserving("onHeading") { main.post { startHeading() } }
    OnStopObserving("onHeading") { main.post { stopHeading() } }
    OnStartObserving("onCells") { main.post { startCells() } }
    OnStopObserving("onCells") { main.post { stopCells() } }

    OnDestroy {
      main.post { stopGnss(); stopCells(); stopHeading() }
    }
  }

  private fun lm() = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
  private fun tm() = context.getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager

  // ---------------- GNSS ----------------

  @SuppressLint("MissingPermission")
  private fun startGnss() {
    if (gnssCallback != null) return
    val cb = object : GnssStatus.Callback() {
      override fun onSatelliteStatusChanged(status: GnssStatus) {
        lastSats = (0 until status.satelliteCount).map { i ->
          mapOf(
            "constellation" to constellation(status.getConstellationType(i)),
            "svid" to status.getSvid(i),
            "cn0" to status.getCn0DbHz(i).toDouble(),
            "elevation" to status.getElevationDegrees(i).toDouble(),
            "azimuth" to status.getAzimuthDegrees(i).toDouble(),
            "usedInFix" to status.usedInFix(i),
            "hasAlmanac" to status.hasAlmanacData(i),
            "hasEphemeris" to status.hasEphemerisData(i),
            "carrierHz" to if (status.hasCarrierFrequencyHz(i)) status.getCarrierFrequencyHz(i).toDouble() else null,
          )
        }
        emitGnss()
      }

      override fun onFirstFix(ttffMillis: Int) {
        ttffMs = ttffMillis
        emitGnss()
      }
    }
    val ll = LocationListener { loc ->
      lastFix = mapOf(
        "latitude" to loc.latitude,
        "longitude" to loc.longitude,
        "accuracy" to loc.accuracy.toDouble(),
        "altitude" to if (loc.hasAltitude()) loc.altitude else null,
        "speed" to if (loc.hasSpeed()) loc.speed.toDouble() else null,
        "bearing" to if (loc.hasBearing()) loc.bearing.toDouble() else null,
        "time" to loc.time.toDouble(),
      )
      emitGnss()
    }
    try {
      val lm = lm()
      lm.registerGnssStatusCallback(cb, main)
      // Most chips only report satellites while an app is asking for GPS fixes.
      lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, ll, Looper.getMainLooper())
      gnssCallback = cb
      locationListener = ll
      emitGnss()
    } catch (e: SecurityException) {
      sendEvent("onGnss", mapOf("error" to "permission"))
    }
  }

  private fun stopGnss() {
    gnssCallback?.let { lm().unregisterGnssStatusCallback(it) }
    locationListener?.let { lm().removeUpdates(it) }
    gnssCallback = null
    locationListener = null
  }

  private fun emitGnss() {
    sendEvent(
      "onGnss",
      mapOf(
        "satellites" to lastSats,
        "fix" to lastFix,
        "ttffMs" to ttffMs,
        "gpsEnabled" to lm().isProviderEnabled(LocationManager.GPS_PROVIDER),
      )
    )
  }

  private fun constellation(type: Int) = when (type) {
    GnssStatus.CONSTELLATION_GPS -> "GPS"
    GnssStatus.CONSTELLATION_GLONASS -> "GLONASS"
    GnssStatus.CONSTELLATION_GALILEO -> "GALILEO"
    GnssStatus.CONSTELLATION_BEIDOU -> "BEIDOU"
    GnssStatus.CONSTELLATION_QZSS -> "QZSS"
    GnssStatus.CONSTELLATION_IRNSS -> "IRNSS"
    GnssStatus.CONSTELLATION_SBAS -> "SBAS"
    else -> "UNKNOWN"
  }

  // ---------------- Compass ----------------

  private fun sm() = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager

  /** Magnetic heading of the phone (where the top edge, or the back camera when held upright, points). */
  private fun startHeading() {
    if (headingListener != null) return
    val sm = sm()
    val sensor = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
    if (sensor == null) {
      sendEvent("onHeading", mapOf("error" to "no-sensor"))
      return
    }
    smoothed = false
    val rot = FloatArray(9)
    val remapped = FloatArray(9)
    val orient = FloatArray(3)
    val l = object : SensorEventListener {
      override fun onSensorChanged(e: SensorEvent) {
        SensorManager.getRotationMatrixFromVector(rot, e.values)
        SensorManager.getOrientation(rot, orient)
        // Held upright (screen facing you), use the direction the back of the phone faces.
        if (kotlin.math.abs(orient[1]) > Math.toRadians(60.0)) {
          SensorManager.remapCoordinateSystem(rot, SensorManager.AXIS_X, SensorManager.AXIS_Z, remapped)
          SensorManager.getOrientation(remapped, orient)
        }
        val a = orient[0].toDouble()
        // Low-pass on the unit circle so 359°→1° doesn't swing through 180°.
        if (!smoothed) {
          smoothSin = kotlin.math.sin(a); smoothCos = kotlin.math.cos(a); smoothed = true
        } else {
          smoothSin += 0.2 * (kotlin.math.sin(a) - smoothSin)
          smoothCos += 0.2 * (kotlin.math.cos(a) - smoothCos)
        }
        val deg = (Math.toDegrees(kotlin.math.atan2(smoothSin, smoothCos)) + 360.0) % 360.0
        val now = System.currentTimeMillis()
        val diff = if (lastHeadingSent.isNaN()) 999.0 else kotlin.math.abs(((deg - lastHeadingSent + 540.0) % 360.0) - 180.0)
        if (now - lastHeadingAt >= 80 && diff >= 1.0) {
          lastHeadingSent = deg
          lastHeadingAt = now
          sendEvent("onHeading", mapOf("magnetic" to deg, "accuracy" to headingAccuracy))
        }
      }

      override fun onAccuracyChanged(s: Sensor, accuracy: Int) {
        headingAccuracy = accuracy
      }
    }
    sm.registerListener(l, sensor, SensorManager.SENSOR_DELAY_UI, main)
    headingListener = l
  }

  private fun stopHeading() {
    headingListener?.let { sm().unregisterListener(it) }
    headingListener = null
    lastHeadingSent = Double.NaN
  }

  // ---------------- Cells ----------------

  private fun startCells() {
    if (cellsRunning) return
    cellsRunning = true
    main.post(cellTick)
  }

  private fun stopCells() {
    cellsRunning = false
    main.removeCallbacks(cellTick)
  }

  @SuppressLint("MissingPermission")
  private fun refreshCells() {
    val tm = tm()
    try {
      // Asks the modem to rescan; falls back to the cached list on error.
      tm.requestCellInfoUpdate(executor, object : TelephonyManager.CellInfoCallback() {
        override fun onCellInfo(cellInfo: MutableList<CellInfo>) = emitCells(cellInfo)
        override fun onError(errorCode: Int, detail: Throwable?) {
          try {
            emitCells(tm.allCellInfo ?: emptyList())
          } catch (e: SecurityException) {
            sendEvent("onCells", mapOf("error" to "permission"))
          }
        }
      })
    } catch (e: SecurityException) {
      sendEvent("onCells", mapOf("error" to "permission"))
    } catch (e: Exception) {
      sendEvent("onCells", mapOf("error" to (e.message ?: e.javaClass.simpleName)))
    }
  }

  private fun emitCells(cells: List<CellInfo>) {
    val tm = tm()
    sendEvent(
      "onCells",
      mapOf(
        "operator" to tm.networkOperatorName.takeIf { it.isNotBlank() },
        "towers" to cells.mapNotNull(::parse),
        "time" to System.currentTimeMillis().toDouble(),
      )
    )
  }

  private fun tower(
    tech: String, info: CellInfo, mcc: String?, mnc: String?, area: Int?, cellId: Long?,
    pci: Int?, channel: Int?, bands: IntArray?, dbm: Int?, level: Int, ta: Int?,
    details: Map<String, Any?>,
  ): Map<String, Any?> = mapOf(
    "tech" to tech,
    "registered" to info.isRegistered,
    "mcc" to mcc,
    "mnc" to mnc,
    "area" to area,
    // Cell ids can exceed 2^31 (5G NCI is 36 bits); doubles hold them exactly.
    "cellId" to cellId?.toDouble(),
    "pci" to pci,
    "channel" to channel,
    "bands" to (bands?.toList() ?: emptyList<Int>()),
    "dbm" to dbm,
    "level" to level,
    "timingAdvance" to ta,
    "details" to details.filterValues { it != null },
  )

  private fun parse(info: CellInfo): Map<String, Any?>? = when (info) {
    is CellInfoLte -> {
      val id = info.cellIdentity
      val s = info.cellSignalStrength
      tower(
        "LTE", info, id.mccString, id.mncString, id.tac.ok(), id.ci.ok()?.toLong(), id.pci.ok(), id.earfcn.ok(),
        if (Build.VERSION.SDK_INT >= 30) id.bands else null, s.rsrp.ok(), s.level, s.timingAdvance.ok(),
        mapOf(
          "rsrp" to s.rsrp.ok(), "rsrq" to s.rsrq.ok(), "snr" to s.rssnr.ok(), "rssi" to s.rssi.ok(),
          "cqi" to s.cqi.ok(), "bandwidthKhz" to id.bandwidth.ok(),
        ),
      )
    }
    is CellInfoNr -> {
      val id = info.cellIdentity as CellIdentityNr
      val s = info.cellSignalStrength as CellSignalStrengthNr
      tower(
        "NR", info, id.mccString, id.mncString, id.tac.ok(), id.nci.ok(), id.pci.ok(), id.nrarfcn.ok(),
        if (Build.VERSION.SDK_INT >= 30) id.bands else null, s.ssRsrp.ok(), s.level,
        if (Build.VERSION.SDK_INT >= 34) s.timingAdvanceMicros.ok() else null,
        mapOf("rsrp" to s.ssRsrp.ok(), "rsrq" to s.ssRsrq.ok(), "sinr" to s.ssSinr.ok(), "csiRsrp" to s.csiRsrp.ok()),
      )
    }
    is CellInfoWcdma -> {
      val id = info.cellIdentity
      val s = info.cellSignalStrength
      tower(
        "WCDMA", info, id.mccString, id.mncString, id.lac.ok(), id.cid.ok()?.toLong(), id.psc.ok(), id.uarfcn.ok(),
        null, s.dbm.ok(), s.level, null,
        mapOf("rscp" to s.dbm.ok(), "ecno" to if (Build.VERSION.SDK_INT >= 30) s.ecNo.ok() else null),
      )
    }
    is CellInfoGsm -> {
      val id = info.cellIdentity
      val s = info.cellSignalStrength
      tower(
        "GSM", info, id.mccString, id.mncString, id.lac.ok(), id.cid.ok()?.toLong(), id.bsic.ok(), id.arfcn.ok(),
        null, s.dbm.ok(), s.level, s.timingAdvance.ok(),
        mapOf("rssi" to s.dbm.ok()),
      )
    }
    is CellInfoCdma -> {
      val id = info.cellIdentity
      val s = info.cellSignalStrength
      // CDMA towers broadcast their own position, in units of 0.25 arc-seconds.
      tower(
        "CDMA", info, null, id.systemId.ok()?.toString(), id.networkId.ok(), id.basestationId.ok()?.toLong(),
        null, null, null, s.dbm.ok(), s.level, null,
        mapOf(
          "towerLat" to id.latitude.ok()?.let { it / 14400.0 },
          "towerLon" to id.longitude.ok()?.let { it / 14400.0 },
        ),
      )
    }
    is CellInfoTdscdma -> {
      val id = info.cellIdentity
      val s = info.cellSignalStrength
      tower(
        "TD-SCDMA", info, id.mccString, id.mncString, id.lac.ok(), id.cid.ok()?.toLong(), id.cpid.ok(), id.uarfcn.ok(),
        null, s.dbm.ok(), s.level, null, mapOf("rscp" to s.rscp.ok()),
      )
    }
    else -> null
  }
}
