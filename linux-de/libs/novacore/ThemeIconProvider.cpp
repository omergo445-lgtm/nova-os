#include "ThemeIconProvider.h"
#include <QColor>
#include <QFile>
#include <QFont>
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
            // Reverse-DNS desktop IDs like com.mitchellh.ghostty or dev.zed.Zed -> try short basename too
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
        const int pad = qMax(2, px / 10);
        p.drawRoundedRect(QRect(pad, pad, px - pad * 2, px - pad * 2), px * 0.22, px * 0.22);
        p.setPen(Qt::white);
        QFont f;
        f.setPixelSize(qMax(10, int(px * 0.44)));
        f.setBold(true);
        p.setFont(f);
        const QString glyph = id.isEmpty() ? QStringLiteral("N") : id.section('.', -1).left(1).toUpper();
        p.drawText(pm.rect(), Qt::AlignCenter, glyph);
    }
    if (size) *size = pm.size();
    return pm;
}
