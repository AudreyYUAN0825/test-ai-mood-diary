import { useState } from 'react';
import { Modal } from './Modal';

interface SettingsModalProps {
  open: boolean;
  hasApiKey: boolean;
  onClose: () => void;
  onSaveKey: (key: string) => Promise<void>;
  onRemoveKey: () => Promise<void>;
  onClearData: () => Promise<void>;
}

export function SettingsModal({
  open,
  hasApiKey,
  onClose,
  onSaveKey,
  onRemoveKey,
  onClearData,
}: SettingsModalProps) {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await onSaveKey(apiKey);
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'API Key 保存失败',
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await onRemoveKey();
    } catch (removeError) {
      setError(
        removeError instanceof Error ? removeError.message : 'API Key 移除失败',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="settingsTitle"
      title="设置"
      subtitle="你的日记保存在这台 Mac 上"
    >
      <label className="field-label" htmlFor="apiKeyInput">
        DeepSeek API Key
      </label>
      <input
        className="field-input"
        id="apiKeyInput"
        type={showKey ? 'text' : 'password'}
        autoComplete="off"
        value={apiKey}
        placeholder={hasApiKey ? '已安全保存，输入新 Key 可替换' : 'sk-••••••••'}
        onChange={(event) => setApiKey(event.target.value)}
      />
      <p className="field-help">
        Key 使用 macOS Keychain 加密，仅由主进程读取。分析时，当前日记正文会发送至
        DeepSeek API。
      </p>
      <div className="key-status" data-configured={hasApiKey}>
        <span />
        {hasApiKey ? 'API Key 已配置' : '尚未配置 API Key'}
      </div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <div className="settings-actions">
        <button
          className="primary-action"
          type="button"
          disabled={busy || (!apiKey.trim() && !hasApiKey)}
          onClick={save}
        >
          {apiKey.trim() ? '保存新 Key' : '完成'}
        </button>
        <button
          className="secondary-action"
          type="button"
          onClick={() => setShowKey((value) => !value)}
        >
          {showKey ? '隐藏输入' : '显示输入'}
        </button>
        {hasApiKey ? (
          <button
            className="secondary-action"
            type="button"
            disabled={busy}
            onClick={remove}
          >
            移除 Key
          </button>
        ) : null}
      </div>
      <div className="danger-zone">
        <h3>清空本地日记</h3>
        <p>此操作会永久删除这台 Mac 上的全部 MoodInk 记录，无法撤销。</p>
        <button
          className="danger-action"
          type="button"
          disabled={busy}
          onClick={onClearData}
        >
          清空所有数据
        </button>
      </div>
    </Modal>
  );
}
