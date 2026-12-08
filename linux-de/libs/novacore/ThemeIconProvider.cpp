#include "ThemeIconProvider.h"
#include <QColor>
#include <QFile>
#include <QIcon>
#include <QPainter>
#include <QPixmap>
#include <QSettings>
#include <QStandardPaths>

void ThemeIconProvider::applyIconTheme()
{
    QStringList paths = QIcon::themeSearchPaths();
    for (const QString &extra : {
             QStandardPaths::writableLocation(QStandardPaths::GenericDataLocation) + "/icons",
             QStringLiteral("/usr/local/share/icons"),
             QStringLiteral("/usr/share/icons"),
             QStringLiteral("/usr/share/pixmaps")}) {
        if (!extra.isEmpty() && !paths.contains(extra))
            paths.append(extra);
    }
    QIcon::setThemeSearchPaths(paths);

    QSettings s(QStandardPaths::writableLocation(QStandardPaths::ConfigLocation) + "/nova-de/config.ini",
                QSettings::IniFormat);
    const QString theme = s.value("appearance/iconTheme", "Papirus-Dark").toString();
    QIcon::setThemeName(theme);
    QIcon::setFallbackThemeName(QStringLiteral("Papirus"));
}

QPixmap ThemeIconProvider::requestPixmap(const QString &id, QSize *size, const QSize &requestedSize)
{
    const int px = requestedSize.width() > 0 ? requestedSize.width() : 64;
    QIcon icon;
    if (id.startsWith('/') && QFile::exists(id)) {
        icon = QIcon(id);
    } else if (!id.isEmpty()) {
        icon = QIcon::fromTheme(id);
        if (icon.isNull() && id.contains('.')) {
            const QString shortName = id.section('.', -1).toLower();
            icon = QIcon::fromTheme(shortName);
        }
    }
    if (icon.isNull())
        icon = QIcon::fromTheme(QStringLiteral("application-x-executable"));

    QPixmap pm = icon.pixmap(QSize(px, px));
    if (pm.isNull()) {
        pm = QPixmap(px, px);
        pm.fill(Qt::transparent);
        QPainter p(&pm);
        p.setRenderHint(QPainter::Antialiasing, true);
        p.setPen(Qt::NoPen);
        p.setBrush(QColor(78, 138, 255, 210));
        const int pad = qMax(2, px / 8);
        p.drawRoundedRect(QRect(pad, pad, px - pad * 2, px - pad * 2), px * 0.22, px * 0.22);
        p.setBrush(QColor(255, 255, 255, 190));
        const int inner = qMax(4, px / 3);
        p.drawRoundedRect(QRect((px - inner) / 2, (px - inner) / 2, inner, inner), inner * 0.3, inner * 0.3);
    }
    if (size) *size = pm.size();
    return pm;
}
