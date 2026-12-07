#include "NovaTheme.h"
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QImageReader>
#include <QSettings>
#include <QStandardPaths>
#include <QUrl>
#include <algorithm>
#include <cmath>

static QString cfgFile()
{
    return QStandardPaths::writableLocation(QStandardPaths::ConfigLocation) + "/nova-de/config.ini";
}

QString NovaTheme::dataDir()
{
    const QByteArray env = qgetenv("NOVA_DATA_DIR");
    return env.isEmpty() ? QStringLiteral("/usr/share/nova-de") : QString::fromLocal8Bit(env);
}

QString NovaTheme::configDir()
{
    return QFileInfo(cfgFile()).absolutePath();
}

NovaTheme::NovaTheme(QObject *parent) : QObject(parent)
{
    QDir().mkpath(configDir());
    if (m_wallpaper.isEmpty())
        m_wallpaper = dataDir() + "/wallpapers/tahoe-dawn.svg";
    load();
    analyzeWallpaper();
    m_watcher.addPath(configDir());
    if (QFile::exists(cfgFile()))
        m_watcher.addPath(cfgFile());
    connect(&m_watcher, &QFileSystemWatcher::fileChanged, this, &NovaTheme::onFileChanged);
    connect(&m_watcher, &QFileSystemWatcher::directoryChanged, this, &NovaTheme::onFileChanged);
}

bool NovaTheme::load()
{
    QSettings s(cfgFile(), QSettings::IniFormat);
    bool changed = false;
    auto upd = [&](auto &field, const auto &val) {
        if (field != val) { field = val; changed = true; }
    };
    upd(m_mode, s.value("appearance/mode", m_mode).toString());
    upd(m_clearGlass, s.value("appearance/clearGlass", m_clearGlass).toBool());
    upd(m_liteGpu, s.value("appearance/liteGpu", m_liteGpu).toBool());
    upd(m_sounds, s.value("appearance/sounds", m_sounds).toBool());
    upd(m_autoAccent, s.value("appearance/autoAccent", m_autoAccent).toBool());
    upd(m_accent, QColor(s.value("appearance/accent", m_accent.name()).toString()));
    upd(m_blur, s.value("appearance/blur", m_blur).toInt());
    upd(m_pinned, s.value("dock/pinned", m_pinned).toStringList());
    upd(m_dockMagnify, s.value("dock/magnify", m_dockMagnify).toBool());
    upd(m_dockIconSize, s.value("dock/iconSize", m_dockIconSize).toInt());
    const QString wp = s.value("appearance/wallpaper", m_wallpaper).toString();
    if (wp != m_wallpaper) { m_wallpaper = wp; analyzeWallpaper(); changed = true; }
    return changed;
}

void NovaTheme::save()
{
    {
        QSettings s(cfgFile(), QSettings::IniFormat);
        s.setValue("appearance/mode", m_mode);
        s.setValue("appearance/clearGlass", m_clearGlass);
        s.setValue("appearance/liteGpu", m_liteGpu);
        s.setValue("appearance/sounds", m_sounds);
        s.setValue("appearance/autoAccent", m_autoAccent);
        s.setValue("appearance/accent", m_accent.name());
        s.setValue("appearance/blur", m_blur);
        s.setValue("dock/pinned", m_pinned);
        s.setValue("dock/magnify", m_dockMagnify);
        s.setValue("dock/iconSize", m_dockIconSize);
        s.setValue("appearance/wallpaper", m_wallpaper);
        s.sync();
    }
    if (!m_watcher.files().contains(cfgFile()) && QFile::exists(cfgFile()))
        m_watcher.addPath(cfgFile());
}

void NovaTheme::onFileChanged()
{
    if (!m_watcher.files().contains(cfgFile()) && QFile::exists(cfgFile()))
        m_watcher.addPath(cfgFile());
    if (load())
        emit changed();
}

void NovaTheme::setMode(const QString &mode)
{
    if (mode == m_mode || (mode != "light" && mode != "dark" && mode != "midnight")) return;
    m_mode = mode; save(); emit changed();
}
void NovaTheme::setClearGlass(bool v) { if (v == m_clearGlass) return; m_clearGlass = v; save(); emit changed(); }
void NovaTheme::setLiteGpu(bool v) { if (v == m_liteGpu) return; m_liteGpu = v; save(); emit changed(); }
void NovaTheme::setSoundsEnabled(bool v) { if (v == m_sounds) return; m_sounds = v; save(); emit changed(); }
void NovaTheme::setAutoAccent(bool v) { if (v == m_autoAccent) return; m_autoAccent = v; save(); emit changed(); }
void NovaTheme::setAccent(const QColor &c) { if (!c.isValid() || c == m_accent) return; m_accent = c; m_autoAccent = false; save(); emit changed(); }
void NovaTheme::setPinnedApps(const QStringList &p) { if (p == m_pinned) return; m_pinned = p; save(); emit changed(); }
void NovaTheme::setDockMagnify(bool v) { if (v == m_dockMagnify) return; m_dockMagnify = v; save(); emit changed(); }
void NovaTheme::setDockIconSize(int px) { px = std::clamp(px, 32, 72); if (px == m_dockIconSize) return; m_dockIconSize = px; save(); emit changed(); }
void NovaTheme::setBlurRadius(int r) { r = std::clamp(r, 8, 64); if (r == m_blur) return; m_blur = r; save(); emit changed(); }

void NovaTheme::setWallpaper(const QString &path)
{
    QString p = path;
    if (p.startsWith("file://")) p = QUrl(p).toLocalFile();
    if (p == m_wallpaper) return;
    m_wallpaper = p;
    analyzeWallpaper();
    save();
    emit changed();
}

QStringList NovaTheme::builtinWallpapers() const
{
    QDir d(dataDir() + "/wallpapers");
    QStringList out;
    for (const QString &f : d.entryList({"*.svg", "*.png", "*.jpg", "*.webp"}, QDir::Files, QDir::Name))
        out << d.absoluteFilePath(f);
    return out;
}

bool NovaTheme::recommendLiteGpu(int ramMb, bool softwareRenderer)
{
    return softwareRenderer || ramMb <= 8192;
}

void NovaTheme::analyzeWallpaper()
{
    QImageReader r(m_wallpaper);
    r.setScaledSize(QSize(32, 32));
    const QImage img = r.read();
    if (img.isNull()) {
        m_luminance = 0.2;
        m_dominant = QColor();
        return;
    }
    m_luminance = relativeLuminance(img);
    m_dominant = dominantColor(img);
}

qreal NovaTheme::relativeLuminance(const QImage &src)
{
    if (src.isNull()) return 0.0;
    const QImage img = src.convertToFormat(QImage::Format_RGB32);
    auto chan = [](qreal c) {
        c /= 255.0;
        return c <= 0.03928 ? c / 12.92 : std::pow((c + 0.055) / 1.055, 2.4);
    };
    qreal sum = 0;
    for (int y = 0; y < img.height(); ++y) {
        const QRgb *line = reinterpret_cast<const QRgb *>(img.constScanLine(y));
        for (int x = 0; x < img.width(); ++x)
            sum += 0.2126 * chan(qRed(line[x])) + 0.7152 * chan(qGreen(line[x])) + 0.0722 * chan(qBlue(line[x]));
    }
    return sum / (img.width() * img.height());
}

QColor NovaTheme::dominantColor(const QImage &src)
{
    if (src.isNull()) return QColor();
    const QImage img = src.convertToFormat(QImage::Format_RGB32);
    QColor best;
    qreal bestSat = -1;
    qint64 r = 0, g = 0, b = 0;
    for (int y = 0; y < img.height(); ++y)
        for (int x = 0; x < img.width(); ++x) {
            const QColor c = QColor::fromRgb(img.pixel(x, y));
            r += c.red(); g += c.green(); b += c.blue();
            if (c.value() > 90 && c.saturationF() > bestSat) { bestSat = c.saturationF(); best = c; }
        }
    if (best.isValid() && bestSat > 0.25)
        return best.lighter(115);
    const int n = img.width() * img.height();
    return QColor(int(r / n), int(g / n), int(b / n));
}

qreal NovaTheme::solveScrim(const QString &mode, qreal lum, qreal boost)
{
    lum = std::clamp(lum, 0.0, 1.0);
    qreal base;
    if (mode == "light") base = 0.66 + (1.0 - lum) * 0.16;
    else if (mode == "midnight") base = 0.72 + lum * 0.18;
    else base = 0.52 + lum * 0.26;
    return std::clamp(base + boost, 0.38, 0.92);
}

QColor NovaTheme::accent() const
{
    if (m_autoAccent && m_dominant.isValid()) return m_dominant;
    return m_accent;
}

qreal NovaTheme::scrimAlpha() const
{
    return solveScrim(m_mode, m_luminance, m_liteGpu ? 0.10 : 0.0);
}

QColor NovaTheme::surface() const
{
    if (m_mode == "light") return QColor(246, 247, 250);
    if (m_mode == "midnight") return QColor(6, 8, 12);
    return QColor(24, 26, 32);
}
QColor NovaTheme::elevated() const
{
    if (m_mode == "light") return QColor(255, 255, 255);
    if (m_mode == "midnight") return QColor(14, 17, 24);
    return QColor(38, 41, 50);
}
QColor NovaTheme::glass() const
{
    QColor c = surface();
    if (!m_clearGlass) {
        const QColor a = accent();
        c = QColor(int(c.red() * 0.9 + a.red() * 0.1), int(c.green() * 0.9 + a.green() * 0.1),
                   int(c.blue() * 0.9 + a.blue() * 0.1));
    }
    qreal alpha = scrimAlpha() - (m_clearGlass ? 0.08 : 0.0);
    c.setAlphaF(std::clamp(alpha, 0.3, 0.96));
    return c;
}
QColor NovaTheme::ink() const { return m_mode == "light" ? QColor(17, 20, 26) : QColor(245, 247, 250); }
QColor NovaTheme::inkMuted() const { QColor c = ink(); c.setAlphaF(0.62); return c; }
QColor NovaTheme::border() const { return m_mode == "light" ? QColor(0, 0, 0, 31) : QColor(255, 255, 255, 36); }
QColor NovaTheme::specular() const { return m_mode == "light" ? QColor(255, 255, 255, 220) : QColor(255, 255, 255, 90); }
QColor NovaTheme::hover() const { QColor c = ink(); c.setAlphaF(0.08); return c; }
QColor NovaTheme::active() const { QColor c = ink(); c.setAlphaF(0.16); return c; }
