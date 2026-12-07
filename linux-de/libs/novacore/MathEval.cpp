#include "MathEval.h"
#include <QLocale>
#include <QRegularExpression>
#include <cmath>
#include <optional>

namespace {
struct Parser {
    QString s; int pos = 0; bool ok = true;
    void ws() { while (pos < s.size() && s[pos].isSpace()) ++pos; }
    bool eat(QChar c) { ws(); if (pos < s.size() && s[pos] == c) { ++pos; return true; } return false; }
    double expr() {
        double v = term();
        for (;;) { if (eat('+')) v += term(); else if (eat('-')) v -= term(); else break; }
        return v;
    }
    double term() {
        double v = power();
        for (;;) {
            if (eat('*')) v *= power();
            else if (eat('/')) { const double d = power(); if (d == 0) ok = false; else v /= d; }
            else if (eat('%')) { const double d = power(); if (d == 0) ok = false; else v = std::fmod(v, d); }
            else break;
        }
        return v;
    }
    double power() { double b = unary(); if (eat('^')) return std::pow(b, power()); return b; }
    double unary() { if (eat('-')) return -unary(); if (eat('+')) return unary(); return primary(); }
    double primary() {
        ws();
        if (eat('(')) { double v = expr(); if (!eat(')')) ok = false; return v; }
        int start = pos;
        while (pos < s.size() && (s[pos].isDigit() || s[pos] == '.')) ++pos;
        if (start == pos) { ok = false; return 0; }
        bool numOk; double v = s.mid(start, pos - start).toDouble(&numOk);
        if (!numOk) ok = false;
        return v;
    }
};

std::optional<double> convert(double v, const QString &from, const QString &to)
{
    if (from == "f" && to == "c") return (v - 32) * 5 / 9;
    if (from == "c" && to == "f") return v * 9 / 5 + 32;
    if (from == "km" && to == "mi") return v * 0.621371;
    if (from == "mi" && to == "km") return v / 0.621371;
    if (from == "kg" && to == "lb") return v * 2.20462;
    if (from == "lb" && to == "kg") return v / 2.20462;
    if (from == "px" && to == "rem") return v / 16;
    if (from == "rem" && to == "px") return v * 16;
    if (from == "gb" && to == "mb") return v * 1024;
    if (from == "mb" && to == "gb") return v / 1024;
    return std::nullopt;
}

QString fmt(double v)
{
    if (!std::isfinite(v)) return {};
    return QLocale::c().toString(std::round(v * 1e8) / 1e8, 'g', 12);
}
}

QString MathEval::evaluate(const QString &input)
{
    const QString in = input.trimmed();
    if (in.isEmpty()) return {};

    static const QRegularExpression unitRe(
        "^(-?\\d+(?:\\.\\d+)?)\\s*([a-z]+)\\s+(?:to|in)\\s+([a-z]+)$", QRegularExpression::CaseInsensitiveOption);
    const auto um = unitRe.match(in);
    if (um.hasMatch()) {
        const auto r = convert(um.captured(1).toDouble(), um.captured(2).toLower(), um.captured(3).toLower());
        if (r) return fmt(*r) + " " + um.captured(3).toUpper();
        return {};
    }

    static const QRegularExpression allowed("^[\\d\\s+\\-*/^%.()]+$");
    static const QRegularExpression hasOp("[+\\-*/^%]");
    if (!allowed.match(in).hasMatch() || !hasOp.match(in).hasMatch()) return {};

    Parser p{in};
    const double v = p.expr();
    p.ws();
    if (!p.ok || p.pos != in.size()) return {};
    return fmt(v);
}
