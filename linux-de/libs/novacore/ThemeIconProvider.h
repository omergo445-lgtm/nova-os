#pragma once
#include <QQuickImageProvider>

/// image://nicon/<icon-theme-name or absolute path>  -> freedesktop icon theme lookup (Papirus by default)
class ThemeIconProvider : public QQuickImageProvider
{
public:
    ThemeIconProvider() : QQuickImageProvider(QQuickImageProvider::Pixmap) {}
    QPixmap requestPixmap(const QString &id, QSize *size, const QSize &requestedSize) override;
    static void applyIconTheme();
};
