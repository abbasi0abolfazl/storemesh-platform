import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../core/auth';
import { faKg, statusLabel, translateOperationalError } from '../../core/format';
import { useScannerField } from '../../core/scanner';
import { ScannerInput } from '../../shared/ScannerInput';
import { ActionButton, Card, EmptyState, NoticeBanner, StatusBadge } from '../../shared/UIPrimitives';

export function QualityStation() {
  const { api, claims, ensureSession } = useAuth();
  const scanField = useScannerField('');
  const [checklists, setChecklists] = useState<any[]>([]);
  const [selectedChecklistId, setSelectedChecklistId] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<'APPROVED' | 'REJECTED' | 'QUARANTINED'>('APPROVED');
  const [notes, setNotes] = useState('');
  const [signingRole, setSigningRole] = useState(claims.roles?.[0] || 'QUALITY_OPERATOR');
  const [confirmed, setConfirmed] = useState(false);
  const [releaseReason, setReleaseReason] = useState('');
  const [destinationZone, setDestinationZone] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    api.qcChecklists().then((list) => {
      setChecklists(list);
      if (list[0]?.id) setSelectedChecklistId(list[0].id);
    }).catch(() => undefined);
  }, [api]);

  const checklist = checklists.find((c) => c.id === selectedChecklistId) || checklists[0];

  const handleInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmed) {
      setNotice({ tone: 'warn', text: 'تأیید و امضای صریح با نقش احرازشده الزامی است.' });
      return;
    }
    if (!scanField.scanVerified || !scanField.value.trim()) {
      setNotice({ tone: 'warn', text: 'اسکن سخت‌افزاری Batch یا Container الزامی است.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      const responses = (checklist?.items || []).map((item: any) => ({
        itemCode: item.code,
        value: answers[item.code] || 'PASS',
      }));
      await api.submitQualityCheck({
        batchCode: scanField.value.trim(),
        checklistId: checklist?.id,
        result,
        responses,
        notes,
        sessionId,
        attestation: { signingRole, confirmed: true },
      });
      setNotice({ tone: 'success', text: 'بازرسی QC و امضای قانونی با موفقیت ثبت شد.' });
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleRelease = async () => {
    if (!confirmed || !scanField.value.trim()) {
      setNotice({ tone: 'warn', text: 'اسکن و تأیید امضای صریح الزامی است.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      await api.releaseQuarantine({
        batchCode: scanField.value.trim(),
        reason: releaseReason,
        ...(destinationZone.trim() ? { destinationZone: destinationZone.trim() } : {}),
        sessionId,
        attestation: { signingRole, confirmed: true },
      });
      setNotice({ tone: 'success', text: 'آزادسازی قرنطینه ثبت شد.' });
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1000px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h2 className="text-[18px] font-extrabold text-[#17342d]">کنترل کیفیت ترمینال (QC)</h2>
        <form onSubmit={handleInspect} className="mt-4 space-y-3">
          <ScannerInput label="اسکن سخت‌افزاری Batch یا Container" scanner={scanField} required />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-[12px] font-bold text-[#425b52]">
              چک‌لیست بازرسی
              <select
                value={selectedChecklistId}
                onChange={(e) => setSelectedChecklistId(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
              >
                {checklists.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.stage}</option>)}
              </select>
            </label>
            <label className="text-[12px] font-bold text-[#425b52]">
              نتیجه بازرسی
              <select
                value={result}
                onChange={(e) => setResult(e.target.value as any)}
                className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
              >
                <option value="APPROVED">APPROVED (تأیید)</option>
                <option value="REJECTED">REJECTED (رد)</option>
                <option value="QUARANTINED">QUARANTINED (قرنطینه)</option>
              </select>
            </label>
          </div>

          {(checklist?.items || []).length > 0 && (
            <div className="space-y-2 rounded-xl border border-[#dce6e1] bg-[#f8fbf9] p-3">
              {checklist.items.map((item: any) => (
                <div key={item.code} className="flex items-center justify-between gap-2 text-[12px]">
                  <span>{item.prompt}</span>
                  <select
                    value={answers[item.code] || 'PASS'}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [item.code]: e.target.value }))}
                    className="h-9 rounded-lg border border-[#cbd9d3] bg-white px-2"
                  >
                    <option value="PASS">PASS</option>
                    <option value="FAIL">FAIL</option>
                    <option value="NA">N/A</option>
                  </select>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="یادداشت بازرسی"
              className="h-11 rounded-xl border border-[#cbd9d3] px-3 text-[13px]"
            />
            <select
              value={signingRole}
              onChange={(e) => setSigningRole(e.target.value)}
              className="h-11 rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
            >
              {(claims.roles || ['QUALITY_OPERATOR']).map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          <label className="flex items-center gap-2 text-[12px] font-bold text-[#17342d]">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            نتیجه را با نقش احرازشده امضا و تأیید می‌کنم
          </label>

          <div className="flex flex-wrap gap-2">
            <ActionButton type="submit" disabled={busy}>ثبت بازرسی QC</ActionButton>
            <input
              value={releaseReason}
              onChange={(e) => setReleaseReason(e.target.value)}
              placeholder="علت آزادسازی قرنطینه"
              className="h-10 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[12px]"
            />
            <input
              value={destinationZone}
              onChange={(e) => setDestinationZone(e.target.value)}
              placeholder="زون مقصد (اختیاری)"
              dir="ltr"
              className="h-10 w-44 rounded-xl border border-[#cbd9d3] px-3 text-[12px]"
            />
            <ActionButton secondary disabled={busy} onClick={handleRelease}>آزادسازی قرنطینه</ActionButton>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function TransferStation() {
  const { api, ensureSession } = useAuth();
  const containerScanner = useScannerField('');
  const [containers, setContainers] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [targetZone, setTargetZone] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [cont, zn] = await Promise.all([api.containers(), api.masterData('zones')]);
    setContainers(cont);
    setZones(zn);
    if (!targetZone && zn[0]?.code) setTargetZone(zn[0].code);
  }, [api, targetZone]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const handleMove = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (!containerScanner.scanVerified || !containerScanner.value.trim()) throw new Error('اسکن سخت‌افزاری ظرف الزامی است');
      const found = containers.find((c) => c.code === containerScanner.value.trim());
      if (!found) throw new Error('ظرف اسکن‌شده در سیستم یافت نشد');
      const sessionId = await ensureSession();
      await api.moveContainer(found.id, {
        zone: targetZone,
        destinationZoneCode: targetZone,
        scannedContainerId: found.id,
        sessionId,
        reason,
      });
      containerScanner.clear(true);
      setNotice({ tone: 'success', text: `ظرف ${found.code} به زون ${targetZone} منتقل شد.` });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[920px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h2 className="text-[18px] font-extrabold text-[#17342d]">جابجایی ظرف بین زون‌ها</h2>
        <form onSubmit={handleMove} className="mt-4 space-y-3">
          <ScannerInput label="اسکن QR ظرف" scanner={containerScanner} required devSuggestedCode={containers[0]?.code} />
          <label className="block text-[12px] font-bold text-[#425b52]">
            زون مقصد
            <select
              value={targetZone}
              onChange={(e) => setTargetZone(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
            >
              {zones.map((z) => <option key={z.code} value={z.code}>{z.name || z.code}</option>)}
            </select>
          </label>
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="توضیحات جابجایی (اختیاری)"
            className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[13px]"
          />
          <ActionButton type="submit" disabled={busy} fullWidth>ثبت جابجایی</ActionButton>
        </form>
      </Card>
    </div>
  );
}

export function ConsumablesStation() {
  const { api } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const list = await api.consumables();
    const active = list.filter((x: any) => x.status !== 'INACTIVE');
    setItems(active);
    if (!selectedId && active[0]?.id) setSelectedId(active[0].id);
  }, [api, selectedId]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const handleReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !(Number(qty) > 0)) return;
    setBusy(true);
    setNotice(null);
    try {
      await api.receiveConsumable(selectedId, { quantity: Number(qty), source: note.trim() || 'دریافت ایستگاهی' });
      setQty('');
      setNote('');
      setNotice({ tone: 'success', text: 'ورود قلم مصرفی با موفقیت ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[960px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h2 className="text-[18px] font-extrabold text-[#17342d]">دریافت اقلام مصرفی</h2>
        {items.length === 0 ? (
          <EmptyState>قلم مصرفی فعالی ثبت نشده است.</EmptyState>
        ) : (
          <form onSubmit={handleReceive} className="mt-4 space-y-3">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
            >
              {items.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name || x.code} · موجودی فعلی: {faKg(x.stockQty ?? x.qty ?? 0)}
                </option>
              ))}
            </select>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="number"
                min="1"
                step="1"
                required
                placeholder="تعداد ورودی"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                dir="ltr"
                className="h-11 rounded-xl border border-[#cbd9d3] px-3 text-[13px]"
              />
              <input
                placeholder="یادداشت (اختیاری)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="h-11 rounded-xl border border-[#cbd9d3] px-3 text-[13px]"
              />
            </div>
            <ActionButton type="submit" disabled={busy} fullWidth>ثبت ورود قلم مصرفی</ActionButton>
          </form>
        )}
      </Card>
    </div>
  );
}
