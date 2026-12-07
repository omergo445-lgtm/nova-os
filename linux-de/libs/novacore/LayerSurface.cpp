#include "LayerSurface.h"
#include <QGuiApplication>
#include <QScreen>

#ifdef NOVA_HAVE_LAYERSHELL
#include <LayerShellQt/Shell>
#include <LayerShellQt/Window>
#endif

void LayerSurface::componentComplete() { apply(); }

void LayerSurface::apply()
{
    if (!m_window) return;
    const bool wayland = QGuiApplication::platformName().startsWith("wayland");

#ifdef NOVA_HAVE_LAYERSHELL
    if (wayland) {
        auto *lw = LayerShellQt::Window::get(m_window);
        using W = LayerShellQt::Window;
        lw->setScope(m_scope);
        lw->setLayer(m_layer == "background" ? W::LayerBackground
                     : m_layer == "bottom"   ? W::LayerBottom
                     : m_layer == "overlay"  ? W::LayerOverlay
                                             : W::LayerTop);
        W::Anchors a;
        if (m_anchors.contains("top")) a |= W::AnchorTop;
        if (m_anchors.contains("bottom")) a |= W::AnchorBottom;
        if (m_anchors.contains("left")) a |= W::AnchorLeft;
        if (m_anchors.contains("right")) a |= W::AnchorRight;
        lw->setAnchors(a);
        lw->setExclusiveZone(m_zone);
        lw->setMargins(QMargins(m_ml, m_mt, m_mr, m_mb));
        lw->setKeyboardInteractivity(m_keyboard == "exclusive" ? W::KeyboardInteractivityExclusive
                                     : m_keyboard == "ondemand" ? W::KeyboardInteractivityOnDemand
                                                                : W::KeyboardInteractivityNone);
        m_window->setVisible(true);
        return;
    }
#endif

    // Fallback (dev/tests): frameless positioned window
    Q_UNUSED(wayland)
    QScreen *s = m_window->screen() ? m_window->screen() : QGuiApplication::primaryScreen();
    const QRect g = s->geometry();
    const bool l = m_anchors.contains("left"), r = m_anchors.contains("right");
    const bool t = m_anchors.contains("top"), b = m_anchors.contains("bottom");
    m_window->setFlags(Qt::FramelessWindowHint | Qt::WindowStaysOnTopHint | Qt::Tool);
    int w = m_window->width(), h = m_window->height();
    if (l && r) w = g.width() - m_ml - m_mr;
    if (t && b) h = g.height() - m_mt - m_mb;
    int x = g.x() + (l ? m_ml : r ? g.width() - w - m_mr : (g.width() - w) / 2);
    int y = g.y() + (t ? m_mt : b ? g.height() - h - m_mb : (g.height() - h) / 2);
    m_window->setGeometry(x, y, w, h);
    m_window->setVisible(true);
}
