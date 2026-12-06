/*
 * helpdesk-tool.js
 * 社内ヘルプデスク 一次対応・引き継ぎ票ジェネレーター（vanilla JS）
 */
(function () {
    'use strict';

    var PRESETS = {
        share: {
            category: '共有フォルダのアクセス権',
            requester: '営業部・田中様（異動初日）',
            target: '\\\\filesrv01\\sales\\2026-meeting',
            deadline: '本日 10:00 の定例会議で使用',
            symptom: '異動先の部署共有フォルダを開こうとするとアクセスできない。',
            errorText: 'アクセスが拒否されました',
            scope: '本人のみ（同部署の同僚端末では閲覧可能）',
            nextContact: '9:40（約15分後）',
            escalationTo: '権限管理・AD担当',
            requestAction: '異動申請の反映状況と、対象ADグループへの所属設定を確認いただきたいです。',
            checks: [
                { label: '対象フォルダのパス（UNCパス）を特定した', done: true },
                { label: '同じ部署の別ユーザーで開けるか確認した（範囲切り分け）', done: true },
                { label: '直近の異動・権限変更の有無を確認した', done: true },
                { label: '資格情報キャッシュ・再サインイン要否を確認した', done: false }
            ],
            userGuide: '権限が反映されたあと、Windowsから一度サインアウトして再サインインしていただく手順をご案内します。'
        },
        network: {
            category: '社内サイト・ネットワーク接続',
            requester: '総務部・佐藤様',
            target: 'http://portal.internal/',
            deadline: '本日 14:00 までに社内申請を提出予定',
            symptom: '普段どおりサイト名を入力しても社内ポータルが開かない。',
            errorText: 'このサイトにアクセスできません（名前解決タイムアウト）',
            scope: '確認中（検証端末ではIP直指定のみ表示可）',
            nextContact: '15分後',
            escalationTo: 'ネットワーク・DNS担当',
            requestAction: '社内DNSの名前解決状況と、対象セグメントでの障害有無を確認いただきたいです。',
            checks: [
                { label: '対象URLとエラー画面の文言を記録した', done: true },
                { label: '周囲の同僚・他端末でも起きているか確認した', done: true },
                { label: 'IPアドレス直接指定でのWeb応答を確認した', done: true },
                { label: 'ipconfig /all・プロキシ設定を確認した', done: false }
            ],
            userGuide: 'サイト名から接続先を調べる段階で止まっている可能性があるため、ネットワーク担当に確認を依頼しています。'
        },
        slow: {
            category: 'PC動作遅延・アプリ不調',
            requester: '経理部・鈴木様',
            target: 'Windows 11 業務PC（PC-ACC-012）',
            deadline: '本日中の月次集計作業に支障あり',
            symptom: '今朝からExcelとブラウザの切り替えが極端に遅く、数秒固まる。',
            errorText: '応答なし（エラーコード表示なし）',
            scope: '本人の端末のみ',
            nextContact: '30分後',
            escalationTo: 'クライアントPC運用担当',
            requestAction: '空き容量確保と再起動後も改善しないため、イベントログおよびストレージ状態の確認をお願いします。',
            checks: [
                { label: '発生タイミングと対象アプリを特定した', done: true },
                { label: 'タスクマネージャーでCPU・メモリ・ディスク使用率を確認した', done: true },
                { label: 'Cドライブの空き容量とWindows Update実行有無を確認した', done: true },
                { label: '不要アプリ終了・PC再起動後の変化を確認した', done: false }
            ],
            userGuide: 'まずは現在開いているファイルの保存状況を確認しながら、負荷が高いアプリや空き容量を順に確認いたします。'
        },
        password: {
            category: 'ログイン不可・アカウントロック',
            requester: '物流管理課・高橋様',
            target: '社内Windowsアカウント / Microsoft 365',
            deadline: '直近の出荷確認のため至急ログインしたい',
            symptom: 'パスワードを数回入力し間違えたあと、サインインできなくなった。',
            errorText: '参照されたアカウントは現在ロックアウトされているため、ログオンできません',
            scope: '本人のアカウントのみ',
            nextContact: '10分後',
            escalationTo: 'アカウント管理・セキュリティ担当',
            requestAction: '本人確認済みのため、ロック解除および不審ログイン履歴の有無確認をお願いします。',
            checks: [
                { label: '対象システム（Windows / M365 / 業務アプリ）を特定した', done: true },
                { label: '社内規定に沿った本人確認を完了した', done: true },
                { label: 'CapsLock・NumLock・旧パスワード保存端末の有無を確認した', done: true },
                { label: '多要素認証（MFA）や不審ログイン通知の有無を確認した', done: false }
            ],
            userGuide: 'ご本人確認が取れ次第、アカウントのロック解除手続きを進めます。解除後は新しいパスワードでのログインを一緒に確認いたします。'
        }
    };

    var fields = {
        category: document.getElementById('hd-category'),
        requester: document.getElementById('hd-requester'),
        target: document.getElementById('hd-target'),
        deadline: document.getElementById('hd-deadline'),
        symptom: document.getElementById('hd-symptom'),
        errorText: document.getElementById('hd-error'),
        scope: document.getElementById('hd-scope'),
        nextContact: document.getElementById('hd-next-contact'),
        escalationTo: document.getElementById('hd-escalation-to'),
        requestAction: document.getElementById('hd-request-action')
    };

    var checklistContainer = document.getElementById('hd-checklist');
    var replyOutput = document.getElementById('hd-reply-output');
    var handoffOutput = document.getElementById('hd-handoff-output');
    var readinessScore = document.getElementById('hd-readiness-score');
    var readinessBar = document.getElementById('hd-readiness-bar');
    var readinessNote = document.getElementById('hd-readiness-note');
    var statusRegion = document.getElementById('hd-copy-status');
    var presetButtons = document.querySelectorAll('.tool-preset-btn');

    if (!fields.category || !checklistContainer || !replyOutput || !handoffOutput) {
        return;
    }

    var currentPresetKey = 'share';
    var currentChecks = [];

    function renderChecklist() {
        checklistContainer.innerHTML = '';
        currentChecks.forEach(function (item, idx) {
            var label = document.createElement('label');
            label.className = 'tool-check-item';

            var input = document.createElement('input');
            input.type = 'checkbox';
            input.checked = Boolean(item.done);
            input.id = 'hd-check-' + idx;
            input.addEventListener('change', function () {
                currentChecks[idx].done = input.checked;
                renderOutputs();
            });

            var span = document.createElement('span');
            span.textContent = item.label;

            label.appendChild(input);
            label.appendChild(span);
            checklistContainer.appendChild(label);
        });
    }

    function applyPreset(key) {
        var preset = PRESETS[key];
        if (!preset) return;
        currentPresetKey = key;

        fields.category.value = preset.category;
        fields.requester.value = preset.requester;
        fields.target.value = preset.target;
        fields.deadline.value = preset.deadline;
        fields.symptom.value = preset.symptom;
        fields.errorText.value = preset.errorText;
        fields.scope.value = preset.scope;
        fields.nextContact.value = preset.nextContact;
        fields.escalationTo.value = preset.escalationTo;
        fields.requestAction.value = preset.requestAction;

        currentChecks = preset.checks.map(function (c) {
            return { label: c.label, done: c.done };
        });

        presetButtons.forEach(function (btn) {
            var active = btn.getAttribute('data-preset') === key;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        renderChecklist();
        renderOutputs();
    }

    function valueOrFallback(el, fallback) {
        var v = (el.value || '').trim();
        return v || fallback;
    }

    function updateReadiness() {
        var missing = [];
        if (!(fields.target.value || '').trim()) missing.push('対象（パス・URL・端末）');
        if (!(fields.deadline.value || '').trim()) missing.push('業務上の期限');
        if (!(fields.errorText.value || '').trim()) missing.push('エラー表示');
        if (!(fields.scope.value || '').trim()) missing.push('影響範囲');
        var doneCount = currentChecks.filter(function (c) { return c.done; }).length;
        if (doneCount === 0) missing.push('一次確認チェック');

        var total = 5;
        var score = total - missing.length;
        var pct = Math.round((score / total) * 100);

        readinessScore.textContent = score + ' / ' + total + ' 項目確認済み（' + pct + '%）';
        readinessBar.style.width = pct + '%';

        if (missing.length === 0) {
            readinessNote.textContent = '引き継ぎに必要な基本情報（対象・期限・エラー事実・影響範囲・一次確認）が揃っています。';
        } else {
            readinessNote.textContent = '引き継ぎ前に確認したい項目：' + missing.join('、');
        }
    }

    function renderOutputs() {
        var preset = PRESETS[currentPresetKey] || PRESETS.share;
        var requester = valueOrFallback(fields.requester, 'ご担当者様');
        var category = valueOrFallback(fields.category, 'ITサポートのご相談');
        var target = valueOrFallback(fields.target, '（対象未記入）');
        var deadline = valueOrFallback(fields.deadline, '（期限確認中）');
        var symptom = valueOrFallback(fields.symptom, '（現象確認中）');
        var errorText = valueOrFallback(fields.errorText, '（画面表示を確認中）');
        var scope = valueOrFallback(fields.scope, '（影響範囲を確認中）');
        var nextContact = valueOrFallback(fields.nextContact, '15分後');
        var escalationTo = valueOrFallback(fields.escalationTo, '上位担当');
        var requestAction = valueOrFallback(fields.requestAction, '状況の確認と対応方針のご指示をお願いいたします。');

        var doneList = currentChecks.filter(function (c) { return c.done; });
        var todoList = currentChecks.filter(function (c) { return !c.done; });

        var replyLines = [
            requester + ' へ',
            '',
            'お疲れさまです。社内ヘルプデスク担当です。',
            '「' + category + '」のご連絡を受け付けました。',
            '',
            '■ お伺いした内容',
            '・対象：' + target,
            '・状況：' + symptom,
            '・期限：' + deadline,
            '',
            '■ 現在の対応状況',
            preset.userGuide,
            '現在、' + escalationTo + 'へ確認を依頼しております。',
            '',
            '進展があり次第すぐにご連絡いたします。確認に時間がかかる場合も、' + nextContact + 'に途中経過をお知らせします。',
            '解消後は、ご本人の画面で業務を再開できることまで一緒に確認いたします。'
        ];

        var handoffLines = [
            '【エスカレーション引き継ぎ票】',
            '宛先：' + escalationTo,
            '種別：' + category,
            '申告者：' + requester,
            '業務期限・優先度：' + deadline,
            '対象（パス / URL / 端末）：' + target,
            '現象：' + symptom,
            'エラー表示（事実）：' + errorText,
            '影響範囲：' + scope,
            '',
            '■ 一次対応で確認済みの項目',
            doneList.length
                ? doneList.map(function (c) { return '・[済] ' + c.label; }).join('\n')
                : '・（まだチェックがありません）',
            '',
            '■ 未確認・今後の確認事項',
            todoList.length
                ? todoList.map(function (c) { return '・[未] ' + c.label; }).join('\n')
                : '・（基本チェック完了）',
            '',
            '■ 依頼事項',
            requestAction,
            '',
            '■ 利用者への次回連絡予定',
            nextContact
        ];

        replyOutput.textContent = replyLines.join('\n');
        handoffOutput.textContent = handoffLines.join('\n');
        updateReadiness();
    }

    function copyText(text, label) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () {
                statusRegion.textContent = label + 'をクリップボードにコピーしました。';
            }, function () {
                fallbackCopy(text, label);
            });
            return;
        }
        fallbackCopy(text, label);
    }

    function fallbackCopy(text, label) {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.left = '-9999px';
        document.body.appendChild(area);
        area.select();
        try {
            document.execCommand('copy');
            statusRegion.textContent = label + 'をコピーしました。';
        } catch (err) {
            statusRegion.textContent = '自動コピーに失敗しました。枠内を選択してコピーしてください。';
        }
        document.body.removeChild(area);
    }

    presetButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            applyPreset(btn.getAttribute('data-preset'));
            statusRegion.textContent = '';
        });
    });

    Object.keys(fields).forEach(function (key) {
        fields[key].addEventListener('input', renderOutputs);
    });

    var copyReplyBtn = document.getElementById('hd-copy-reply');
    var copyHandoffBtn = document.getElementById('hd-copy-handoff');
    var resetBtn = document.getElementById('hd-reset-btn');

    if (copyReplyBtn) {
        copyReplyBtn.addEventListener('click', function () {
            copyText(replyOutput.textContent, '利用者への返信文');
        });
    }
    if (copyHandoffBtn) {
        copyHandoffBtn.addEventListener('click', function () {
            copyText(handoffOutput.textContent, '上位担当への引き継ぎ票');
        });
    }
    if (resetBtn) {
        resetBtn.addEventListener('click', function () {
            applyPreset(currentPresetKey);
            statusRegion.textContent = '選択中プリセットの初期値に戻しました。';
        });
    }

    applyPreset('share');
})();
