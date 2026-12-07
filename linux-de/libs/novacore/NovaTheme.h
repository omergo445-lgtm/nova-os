#pragma once
#include <QObject>
#include <QColor>
#include <QFileSystemWatcher>
#include <QImage>
#include <QQmlEngine>

/**
 * NovaTheme: the single source of truth for NOVA DE look & feel.
 * Persisted in ~/.config/nova-de/config.ini and live-synced between every NOVA process
 * (shell, settings, apps) through a file watcher.
 */
class NovaTheme : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    QML_SINGLETON
    Q_PROPERTY(QString mode READ mode WRITE setMode NOTIFY changed)
    Q_PROPERTY(bool clearGlass READ clearGlass WRITE setClearGlass NOTIFY changed)
    Q_PROPERTY(bool liteGpu READ liteGpu WRITE setLiteGpu NOTIFY changed)
    Q_PROPERTY(bool soundsEnabled READ soundsEnabled WRITE setSoundsEnabled NOTIFY changed)
    Q_PROPERTY(bool autoAccent READ autoAccent WRITE setAutoAccent NOTIFY changed)
    Q_PROPERTY(QColor accent READ accent WRITE setAccent NOTIFY changed)
    Q_PROPERTY(int blurRadius READ blurRadius WRITE setBlurRadius NOTIFY changed)
    Q_PROPERTY(QString wallpaper READ wallpaper WRITE setWallpaper NOTIFY changed)
    Q_PROPERTY(qreal wallpaperLuminance READ wallpaperLuminance NOTIFY changed)
    Q_PROPERTY(qreal scrimAlpha READ scrimAlpha NOTIFY changed)
    Q_PROPERTY(bool isDark READ isDark NOTIFY changed)
    Q_PROPERTY(QColor ink READ ink NOTIFY changed)
    Q_PROPERTY(QColor inkMuted READ inkMuted NOTIFY changed)
    Q_PROPERTY(QColor surface READ surface NOTIFY changed)
    Q_PROPERTY(QColor elevated READ elevated NOTIFY changed)
    Q_PROPERTY(QColor glass READ glass NOTIFY changed)
    Q_PROPERTY(QColor border READ border NOTIFY changed)
    Q_PROPERTY(QColor specular READ specular NOTIFY changed)
    Q_PROPERTY(QColor hover READ hover NOTIFY changed)
    Q_PROPERTY(QColor active READ active NOTIFY changed)
    Q_PROPERTY(QString fontFamily READ fontFamily CONSTANT)
    Q_PROPERTY(QStringList pinnedApps READ pinnedApps WRITE setPinnedApps NOTIFY changed)
    Q_PROPERTY(bool dockMagnify READ dockMagnify WRITE setDockMagnify NOTIFY changed)
    Q_PROPERTY(int dockIconSize READ dockIconSize WRITE setDockIconSize NOTIFY changed)

public:
    explicit NovaTheme(QObject *parent = nullptr);

    QString mode() const { return m_mode; }
    bool clearGlass() const { return m_clearGlass; }
    bool liteGpu() const { return m_liteGpu; }
    bool soundsEnabled() const { return m_sounds; }
    bool autoAccent() const { return m_autoAccent; }
    QColor accent() const;
    int blurRadius() const { return m_blur; }
    QString wallpaper() const { return m_wallpaper; }
    qreal wallpaperLuminance() const { return m_luminance; }
    qreal scrimAlpha() const;
    bool isDark() const { return m_mode != QLatin1String("light"); }
    QColor ink() const;
    QColor inkMuted() const;
    QColor surface() const;
    QColor elevated() const;
    QColor glass() const;
    QColor border() const;
    QColor specular() const;
    QColor hover() const;
    QColor active() const;
    QString fontFamily() const { return QStringLiteral("Inter"); }
    /// Each entry is a '|'-separated list of desktop-id candidates (first installed wins).
    QStringList pinnedApps() const { return m_pinned; }
    bool dockMagnify() const { return m_dockMagnify; }
    int dockIconSize() const { return m_dockIconSize; }
    void setPinnedApps(const QStringList &p);
    void setDockMagnify(bool v);
    void setDockIconSize(int px);

    void setMode(const QString &mode);
    void setClearGlass(bool v);
    void setLiteGpu(bool v);
    void setSoundsEnabled(bool v);
    void setAutoAccent(bool v);
    void setAccent(const QColor &c);
    void setBlurRadius(int r);
    void setWallpaper(const QString &path);

    /// Recommended GPU profile for given hardware (<= 8 GB RAM or software rendering => lite).
    Q_INVOKABLE static bool recommendLiteGpu(int ramMb, bool softwareRenderer);
    /// Where shipped data (wallpapers, catalog, extensions) lives: $NOVA_DATA_DIR or /usr/share/nova-de.
    Q_INVOKABLE static QString dataDir();
    Q_INVOKABLE static QString configDir();
    Q_INVOKABLE QStringList builtinWallpapers() const;

    // Pure helpers (unit-tested)
    static qreal relativeLuminance(const QImage &img);
    static QColor dominantColor(const QImage &img);
    static qreal solveScrim(const QString &mode, qreal luminance, qreal boost = 0.0);

signals:
    void changed();

private slots:
    void onFileChanged();

private:
    bool load();
    void save();
    void analyzeWallpaper();

    QString m_mode = QStringLiteral("dark");
    bool m_clearGlass = true;
    bool m_liteGpu = false;
    bool m_sounds = true;
    bool m_autoAccent = true;
    QColor m_accent = QColor(QStringLiteral("#4c9aff"));
    QColor m_dominant;
    int m_blur = 28;
    QStringList m_pinned = {"nova-files", "helium|helium-browser|net.imput.helium", "com.mitchellh.ghostty",
                            "dev.zed.Zed|zed", "nova-store", "nova-ext-studio", "nova-photos",
                            "nova-player", "nova-capture", "nova-settings"};
    bool m_dockMagnify = true;
    int m_dockIconSize = 48;
    QString m_wallpaper;
    qreal m_luminance = 0.2;
    QFileSystemWatcher m_watcher;
};
