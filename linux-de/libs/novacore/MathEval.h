#pragma once
#include <QObject>
#include <QQmlEngine>
#include <QString>

/// Safe recursive-descent calculator + unit conversion for Spotlight. Never uses eval.
class MathEval : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    QML_SINGLETON
public:
    explicit MathEval(QObject *parent = nullptr) : QObject(parent) {}
    /// Returns the formatted result, or an empty string when the input is not a calculation.
    Q_INVOKABLE static QString evaluate(const QString &input);
};
