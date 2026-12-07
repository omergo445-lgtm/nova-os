#pragma once
#include <QObject>
#include <QQmlEngine>
#include <QQmlParserStatus>
#include <QQuickWindow>

/**
 * LayerSurface turns a QML Window into a wlr-layer-shell surface (panel, dock, overlay, wallpaper).
 * On non-Wayland platforms (local dev / tests) it falls back to a frameless, positioned window.
 */
class LayerSurface : public QObject, public QQmlParserStatus
{
    Q_OBJECT
    Q_INTERFACES(QQmlParserStatus)
    QML_ELEMENT
    Q_PROPERTY(QQuickWindow *window READ window WRITE setWindow)
    Q_PROPERTY(QString layer MEMBER m_layer)                 // background | bottom | top | overlay
    Q_PROPERTY(QStringList anchors MEMBER m_anchors)         // top | bottom | left | right
    Q_PROPERTY(int exclusiveZone MEMBER m_zone)
    Q_PROPERTY(QString keyboard MEMBER m_keyboard)           // none | exclusive | ondemand
    Q_PROPERTY(int marginTop MEMBER m_mt)
    Q_PROPERTY(int marginBottom MEMBER m_mb)
    Q_PROPERTY(int marginLeft MEMBER m_ml)
    Q_PROPERTY(int marginRight MEMBER m_mr)
    Q_PROPERTY(QString scope MEMBER m_scope)
public:
    using QObject::QObject;
    QQuickWindow *window() const { return m_window; }
    void setWindow(QQuickWindow *w) { m_window = w; }
    void classBegin() override {}
    void componentComplete() override;

    /// Applies the configuration and shows the window. Safe to call again after hiding.
    Q_INVOKABLE void apply();

private:
    QQuickWindow *m_window = nullptr;
    QString m_layer = "top", m_keyboard = "none", m_scope = "nova";
    QStringList m_anchors;
    int m_zone = 0, m_mt = 0, m_mb = 0, m_ml = 0, m_mr = 0;
};
