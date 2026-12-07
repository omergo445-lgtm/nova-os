#pragma once
#include <QObject>
#include <QQmlEngine>
#include <QVariantList>

class SettingsBackend : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(QVariantList wifiNetworks READ wifiNetworks NOTIFY wifiChanged)
    Q_PROPERTY(QString displaySummary READ displaySummary NOTIFY displayChanged)
public:
    explicit SettingsBackend(QObject *parent = nullptr);
    QVariantList wifiNetworks() const { return m_wifi; }
    QString displaySummary() const { return m_displays; }

    Q_INVOKABLE void scanWifi();
    Q_INVOKABLE void connectWifi(const QString &ssid, const QString &password);
    Q_INVOKABLE void queryDisplays();
    Q_INVOKABLE void reloadCompositor();
    Q_INVOKABLE QVariantList shortcuts() const;

signals:
    void wifiChanged();
    void displayChanged();

private:
    QVariantList m_wifi;
    QString m_displays;
};
