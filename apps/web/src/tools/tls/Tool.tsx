import type { Lang } from '../../lib/i18n';
import ServerTool from '../server/ServerTool';
import ScrollRegion from '../ui/ScrollRegion';
import { describeCheck, describeKey, formatDate, type TlsReport } from './checks';
import { TLS_TOOL } from './text';

const ALERT = { affected: 'alert-danger', leaf_p256: 'alert-warn', ok: 'alert-ok' } as const;

/** Verdict en une phrase, puis la chaîne servie, certificat par certificat. */
function Details({ report, lang }: { report: TlsReport; lang: Lang }) {
  const ui = TLS_TOOL[lang].ui.chain;
  const verdict = ui.verdict[report.verdict];
  return (
    <>
      <div class={`alert ${ALERT[report.verdict]}`}>
        <p class="alert-title">{verdict.title}</p>
        <p>{verdict.text(formatDate(report.deadline, lang))}</p>
      </div>
      <div class="stack">
        <h3 id="tls-chain">{ui.title}</h3>
        <p class="tool-note">{ui.connected(report.host, report.ip, report.protocol ?? '?')}</p>
        <ScrollRegion label={ui.title}>
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col">{ui.position}</th>
                <th scope="col">{ui.certificate}</th>
                <th scope="col">{ui.key}</th>
                <th scope="col">{ui.issuer}</th>
                <th scope="col">{ui.expires}</th>
              </tr>
            </thead>
            <tbody>
              {report.chain.map((cert) => {
                const p256 = cert.key.curve === 'P-256';
                const flagged = p256 && cert.role !== 'leaf';
                return (
                  <tr key={cert.position}>
                    <td>{ui.roles[cert.role]}</td>
                    <th scope="row" class="mono seo-detail">
                      {cert.subject}
                    </th>
                    <td class={flagged ? 'tone-danger' : p256 ? 'tone-warn' : undefined}>
                      {describeKey(cert.key, lang)}
                      {flagged && ` (${ui.blocked})`}
                    </td>
                    <td class="mono seo-detail">{cert.issuer}</td>
                    <td>{formatDate(cert.notAfter, lang)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ScrollRegion>
        {report.root && !report.root.served && (
          <p class="tool-note">
            {report.root.p256 ? ui.rootP256(report.root.name) : ui.rootOther(report.root.name)}
          </p>
        )}
        <p class="tool-note">{ui.limit}</p>
      </div>
    </>
  );
}

/** Vérificateur de chaîne TLS : autorités P-256 (règle de Chrome du 15 mars 2027), clé, nom, validité. */
export default function TlsTool({ lang }: { lang: Lang }) {
  return (
    <ServerTool<TlsReport>
      lang={lang}
      tool="tls"
      filePrefix="verification-p256"
      texts={TLS_TOOL[lang].ui}
      describe={describeCheck}
      extra={(report) => <Details report={report} lang={lang} />}
    />
  );
}
