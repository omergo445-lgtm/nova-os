#include "ThemeIconProvider.h"
#include <QFile>
#include <QIcon>
#include <QPixmap>
#include <QSettings>
#include <QStandardPaths>

void ThemeIconProvider::applyIconTheme()
{
    QSettings s(QStandardPaths::writableLocation(QStandardPaths::ConfigLocation) + "/nova-de/config.ini",
                QSettings::IniFormat);
    const QString theme = s.value("appearance/iconTheme", "Papirus-Dark").toString();
    QIcon::setThemeName(theme);
    QIcon::setFallbackThemeName("hicolor");
}

QPixmap ThemeIconProvider::requestPixmap(const QString &id, QSize *size, const QSize &requestedSize)
{
    const int px = requestedSize.width() > 0 ? requestedSize.width() : 64;
    QIcon icon;
    if (id.startsWith('/') && QFile::exists(id))
        icon = QIcon(id);
    else
        icon = QIcon::fromTheme(id);
    if (icon.isNull())
        icon = QIcon::fromTheme(QStringLiteral("application-x-executable"));
    const QPixmap pm = icon.pixmap(QSize(px, px));
    if (size) *size = pm.size();
    return pm;
}
