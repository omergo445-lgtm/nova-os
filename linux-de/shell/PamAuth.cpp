#include "PamAuth.h"
#include <QtConcurrent>
#include <QFutureWatcher>
#include <cstdlib>
#include <cstring>
#include <string>

#ifdef NOVA_HAVE_PAM
#include <security/pam_appl.h>

namespace {
int conversation(int n, const pam_message **msg, pam_response **resp, void *data)
{
    auto *pw = static_cast<const std::string *>(data);
    *resp = static_cast<pam_response *>(calloc(n, sizeof(pam_response)));
    if (!*resp) return PAM_BUF_ERR;
    for (int i = 0; i < n; ++i)
        if (msg[i]->msg_style == PAM_PROMPT_ECHO_OFF || msg[i]->msg_style == PAM_PROMPT_ECHO_ON)
            (*resp)[i].resp = strdup(pw->c_str());
    return PAM_SUCCESS;
}

bool check(const std::string &user, const std::string &password)
{
    pam_handle_t *h = nullptr;
    std::string pw = password;
    const pam_conv conv{conversation, &pw};
    if (pam_start("nova-lock", user.c_str(), &conv, &h) != PAM_SUCCESS) return false;
    const bool ok = pam_authenticate(h, 0) == PAM_SUCCESS && pam_acct_mgmt(h, 0) == PAM_SUCCESS;
    pam_end(h, PAM_SUCCESS);
    std::fill(pw.begin(), pw.end(), '\0');
    return ok;
}
}
#endif

bool PamAuth::available() const
{
#ifdef NOVA_HAVE_PAM
    return true;
#else
    return false;
#endif
}

QString PamAuth::userName() const { return qEnvironmentVariable("USER", "user"); }

void PamAuth::authenticate(const QString &password)
{
    if (m_busy) return;
    m_busy = true;
    emit busyChanged();
#ifdef NOVA_HAVE_PAM
    const std::string user = userName().toStdString(), pw = password.toStdString();
    auto *w = new QFutureWatcher<bool>(this);
    connect(w, &QFutureWatcher<bool>::finished, this, [this, w] {
        const bool ok = w->result();
        w->deleteLater();
        m_busy = false;
        emit busyChanged();
        emit result(ok);
    });
    w->setFuture(QtConcurrent::run([user, pw] { return check(user, pw); }));
#else
    m_busy = false;
    emit busyChanged();
    emit result(false);
#endif
}
