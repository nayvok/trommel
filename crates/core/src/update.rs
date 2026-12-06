//! Explicit application update check and verified package download.
//!
//! Trommel is distributed as a `.deb` on GitHub Releases. This module never
//! installs or runs anything: it reads the release's `SHA256SUMS`, compares the
//! published version with [`crate::VERSION`], and on an explicit request stores
//! the versioned package in the XDG cache after checking its SHA-256.
//!
//! The check is deliberately not automatic. The daemon never calls this module;
//! only the GUI and the `trommel update` command do, and only after the user
//! asks. The download is HTTPS-only and size-limited. `TROMMEL_RELEASES_BASE`
//! and `TROMMEL_UPDATE_MANIFEST` exist for the loopback-server test and the UI
//! smoke; they are not user-facing settings.

use std::fmt;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};

use anyhow::{anyhow, bail, Context};
use sha2::{Digest, Sha256};

/// Default release base. `latest/download/SHA256SUMS` and
/// `download/v<version>/trommel_<version>_amd64.deb` hang off it.
pub const RELEASES_BASE: &str = "https://github.com/nayvok/trommel/releases";
/// The only architecture the release workflow publishes.
pub const DEB_ARCH: &str = "amd64";

const MANIFEST_NAME: &str = "SHA256SUMS";
const MANIFEST_MAX_BYTES: u64 = 1024 * 1024;
const DEB_MAX_BYTES: u64 = 128 * 1024 * 1024;

/// A strict `X.Y.Z` release version. Tags may carry a leading `v`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Version {
    pub major: u64,
    pub minor: u64,
    pub patch: u64,
}

impl Version {
    /// Parse `X.Y.Z`, `vX.Y.Z` and nothing else.
    ///
    /// Pre-releases and build metadata are rejected on purpose: the release
    /// gate and the changelog use plain `X.Y.Z`, and a strict parser cannot
    /// silently compare `0.9.0-rc1` as if it were `0.9.0`.
    pub fn parse(text: &str) -> Option<Self> {
        let text = text.trim();
        let text = text.strip_prefix('v').unwrap_or(text);
        let mut parts = text.split('.');
        let major = parse_number(parts.next()?)?;
        let minor = parse_number(parts.next()?)?;
        let patch = parse_number(parts.next()?)?;
        if parts.next().is_some() {
            return None;
        }
        let version = Self {
            major,
            minor,
            patch,
        };
        // Reject leading zeros and other spellings that would make the
        // versioned asset name ambiguous.
        if version.to_string() != text {
            return None;
        }
        Some(version)
    }
}

fn parse_number(text: &str) -> Option<u64> {
    if text.is_empty() || !text.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }
    text.parse().ok()
}

impl fmt::Display for Version {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(formatter, "{}.{}.{}", self.major, self.minor, self.patch)
    }
}

/// One published release, as described by its `SHA256SUMS`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Release {
    pub version: Version,
    pub deb_name: String,
    pub deb_url: String,
    pub sha256: String,
    pub release_url: String,
}

/// Result of an explicit check. `UpToDate` and `Available` still carry the
/// release so the UI can open its notes; `Unsupported` explains the host.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Availability {
    UpToDate {
        current: Version,
        release: Release,
    },
    Available {
        current: Version,
        release: Release,
    },
    Unsupported {
        current: Version,
        release: Release,
        reason: String,
    },
}

/// How this binary was installed. Used only to choose honest update guidance.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum InstallKind {
    /// `/usr/bin` or `/usr/local/bin`, typically the `.deb`.
    Package,
    /// `~/.local/bin`, the developer `install.sh` path.
    UserLocal,
    /// Anything else (a debug build, a portable layout).
    Other,
}

/// One explicit check against GitHub Releases.
///
/// Errors are network, manifest or archive errors; a newer release is not an
/// error.
pub fn check() -> anyhow::Result<Availability> {
    let base = releases_base()?;
    let text = fetch_manifest(&base)?;
    let release = parse_manifest(&text, &base)?;
    let current = current_version()?;
    Ok(decide(release, current, std::env::consts::ARCH))
}

fn current_version() -> anyhow::Result<Version> {
    Version::parse(crate::VERSION).ok_or_else(|| {
        anyhow!(
            "current version {} is not a plain X.Y.Z version",
            crate::VERSION
        )
    })
}

fn decide(release: Release, current: Version, arch: &str) -> Availability {
    if arch != "x86_64" {
        return Availability::Unsupported {
            current,
            release,
            reason: format!("no package for {arch}; only {DEB_ARCH} is published"),
        };
    }
    if release.version > current {
        Availability::Available { current, release }
    } else {
        Availability::UpToDate { current, release }
    }
}

/// Parse the released `SHA256SUMS`.
///
/// The file lists the versioned package, its stable alias and the installer.
/// The versioned line is mandatory; the alias digest is cross-checked when it
/// is present; unrelated lines (the installer) are ignored.
pub fn parse_manifest(text: &str, base: &str) -> anyhow::Result<Release> {
    let base = validate_base(base)?;
    let mut versioned: Option<(Version, String, String)> = None;
    let mut alias_digest: Option<String> = None;

    for (index, raw) in text.lines().enumerate() {
        let line = raw.trim();
        if line.is_empty() {
            continue;
        }
        let mut fields = line.split_whitespace();
        let digest = fields.next().unwrap_or_default();
        let name = fields.next().unwrap_or_default();
        if fields.next().is_some() {
            bail!("release manifest line {} is malformed", index + 1);
        }
        if digest.len() != 64 || !digest.bytes().all(|byte| byte.is_ascii_hexdigit()) {
            bail!("release manifest line {} has an invalid SHA-256", index + 1);
        }
        let digest = digest.to_ascii_lowercase();
        let name = name.strip_prefix('*').unwrap_or(name);

        if name == format!("trommel_{DEB_ARCH}.deb") {
            if let Some(previous) = alias_digest.as_deref() {
                if previous != digest {
                    bail!("release manifest lists conflicting digests for {name}");
                }
            }
            alias_digest = Some(digest);
            continue;
        }

        let suffix = format!("_{DEB_ARCH}.deb");
        let Some(version_text) = name
            .strip_prefix("trommel_")
            .and_then(|rest| rest.strip_suffix(&suffix))
        else {
            // `trommel-install.sh` and future unrelated assets.
            continue;
        };
        let Some(version) = Version::parse(version_text) else {
            bail!("release manifest has an unsupported version name: {name}");
        };
        if versioned.is_some() {
            bail!("release manifest lists more than one versioned package");
        }
        versioned = Some((version, name.to_string(), digest));
    }

    let Some((version, deb_name, sha256)) = versioned else {
        bail!("release manifest has no trommel_<version>_{DEB_ARCH}.deb entry");
    };
    if let Some(alias) = alias_digest {
        if alias != sha256 {
            bail!("release manifest: trommel_{DEB_ARCH}.deb and {deb_name} have different digests");
        }
    }

    let deb_url = format!("{base}/download/v{version}/{deb_name}");
    Ok(Release {
        version,
        deb_name,
        deb_url,
        sha256,
        release_url: format!("{base}/tag/v{version}"),
    })
}

/// Download and verify the versioned package into the update cache.
///
/// The returned path is a regular, non-executable file whose SHA-256 matches
/// the release manifest. Re-downloading the same version is a no-op when the
/// cached file still verifies.
pub fn download(release: &Release) -> anyhow::Result<PathBuf> {
    download_into(release, &crate::paths::update_dir())
}

fn download_into(release: &Release, directory: &Path) -> anyhow::Result<PathBuf> {
    if !url_allowed(&release.deb_url) {
        bail!("refusing a non-HTTPS package URL: {}", release.deb_url);
    }
    std::fs::create_dir_all(directory)
        .with_context(|| format!("cannot create {}", directory.display()))?;
    let target = directory.join(&release.deb_name);
    if target.is_file() && verify_file(&target, &release.sha256).is_ok() {
        return Ok(target);
    }

    let partial = directory.join(format!("{}.part", release.deb_name));
    let _ = std::fs::remove_file(&partial);

    let outcome = (|| -> anyhow::Result<()> {
        let agent = agent(std::time::Duration::from_secs(300));
        let response = agent
            .get(&release.deb_url)
            .set("Accept", "application/octet-stream")
            .set("Accept-Encoding", "identity")
            .set("User-Agent", &user_agent())
            .call()
            .map_err(|err| anyhow!("cannot download {}: {err}", release.deb_url))?;
        let mut file = std::fs::File::create(&partial)
            .with_context(|| format!("cannot write {}", partial.display()))?;
        let mut hasher = Sha256::new();
        let mut head = Vec::with_capacity(8);
        let mut total = 0u64;
        let mut reader = response.into_reader().take(DEB_MAX_BYTES + 1);
        let mut buffer = [0u8; 64 * 1024];
        loop {
            let read = reader
                .read(&mut buffer)
                .map_err(|err| anyhow!("cannot read {}: {err}", release.deb_url))?;
            if read == 0 {
                break;
            }
            total += read as u64;
            if total > DEB_MAX_BYTES {
                bail!("download is larger than 128 MiB");
            }
            if head.len() < 8 {
                head.extend_from_slice(&buffer[..read.min(8 - head.len())]);
            }
            hasher.update(&buffer[..read]);
            file.write_all(&buffer[..read])?;
        }
        file.flush()?;
        let actual = finish_digest(hasher);
        if !actual.eq_ignore_ascii_case(&release.sha256) {
            bail!(
                "SHA-256 mismatch for {}: expected {}, got {actual}",
                release.deb_name,
                release.sha256
            );
        }
        if !deb_magic(&head) {
            bail!("downloaded file is not a Debian package");
        }
        Ok(())
    })();

    if let Err(error) = outcome {
        let _ = std::fs::remove_file(&partial);
        return Err(error);
    }
    let _ = std::fs::remove_file(&target);
    std::fs::rename(&partial, &target)
        .with_context(|| format!("cannot move the download to {}", target.display()))?;
    Ok(target)
}

fn verify_file(path: &Path, expected: &str) -> anyhow::Result<()> {
    let mut file = std::fs::File::open(path)?;
    let mut hasher = Sha256::new();
    let mut head = Vec::with_capacity(8);
    let mut total = 0u64;
    let mut buffer = [0u8; 64 * 1024];
    loop {
        let read = file.read(&mut buffer)?;
        if read == 0 {
            break;
        }
        total += read as u64;
        if total > DEB_MAX_BYTES {
            bail!("cached package is larger than 128 MiB");
        }
        if head.len() < 8 {
            head.extend_from_slice(&buffer[..read.min(8 - head.len())]);
        }
        hasher.update(&buffer[..read]);
    }
    let actual = finish_digest(hasher);
    if !actual.eq_ignore_ascii_case(expected) {
        bail!(
            "SHA-256 mismatch for {}: expected {expected}, got {actual}",
            path.display()
        );
    }
    if !deb_magic(&head) {
        bail!("cached file is not a Debian package");
    }
    Ok(())
}

fn deb_magic(head: &[u8]) -> bool {
    head.starts_with(b"!<arch>\n")
}

fn finish_digest(hasher: Sha256) -> String {
    hasher
        .finalize()
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect()
}

#[cfg(test)]
fn hex_digest(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    finish_digest(hasher)
}

/// `sudo apt install '<path>'` with shell-safe quoting. The GUI copies this
/// string; the CLI prints it. Nothing executes it.
pub fn install_command(deb: &Path) -> String {
    format!("sudo apt install {}", shell_quote(&deb.to_string_lossy()))
}

fn shell_quote(value: &str) -> String {
    format!("'{}'", value.replace('\'', "'\\''"))
}

/// Classify a binary path without touching the filesystem or the environment.
pub fn classify_install(exe: &Path, home: &Path) -> InstallKind {
    let exe = exe.canonicalize().unwrap_or_else(|_| exe.to_path_buf());
    let home = home.canonicalize().unwrap_or_else(|_| home.to_path_buf());
    if exe.starts_with(home.join(".local").join("bin")) {
        InstallKind::UserLocal
    } else if exe.starts_with("/usr/bin") || exe.starts_with("/usr/local/bin") {
        InstallKind::Package
    } else {
        InstallKind::Other
    }
}

/// Classify the running binary.
pub fn install_kind() -> InstallKind {
    match std::env::current_exe() {
        Ok(exe) => classify_install(&exe, &crate::paths::home()),
        Err(_) => InstallKind::Other,
    }
}

fn releases_base() -> anyhow::Result<String> {
    match std::env::var_os("TROMMEL_RELEASES_BASE") {
        Some(value) => validate_base(&value.to_string_lossy()),
        None => Ok(RELEASES_BASE.to_string()),
    }
}

fn validate_base(base: &str) -> anyhow::Result<String> {
    let base = base.trim().trim_end_matches('/');
    if base.is_empty() {
        bail!("release base URL is empty");
    }
    if base.chars().any(char::is_whitespace) {
        bail!("release base URL contains whitespace: {base}");
    }
    if let Some(rest) = base.strip_prefix("https://") {
        if rest.is_empty() {
            bail!("release base URL has no host");
        }
        return Ok(base.to_string());
    }
    if is_loopback_http(base) {
        return Ok(base.to_string());
    }
    bail!("release base URL must be HTTPS (loopback HTTP is accepted for tests): {base}")
}

/// Only `http://127.0.0.1:<port>` is accepted, and only through the test
/// override. The authority is checked strictly so `http://127.0.0.1:1@evil`
/// cannot slip through as a loopback URL.
fn is_loopback_http(base: &str) -> bool {
    let Some(rest) = base.strip_prefix("http://127.0.0.1:") else {
        return false;
    };
    let port = rest.split('/').next().unwrap_or_default();
    if port.is_empty() || !port.bytes().all(|byte| byte.is_ascii_digit()) {
        return false;
    }
    matches!(port.parse::<u16>(), Ok(1..=65535))
}

fn url_allowed(url: &str) -> bool {
    if url.starts_with("https://") {
        return true;
    }
    std::env::var_os("TROMMEL_RELEASES_BASE").is_some() && is_loopback_http(url)
}

fn fetch_manifest(base: &str) -> anyhow::Result<String> {
    if let Some(path) = std::env::var_os("TROMMEL_UPDATE_MANIFEST") {
        let path = PathBuf::from(path);
        let bytes = std::fs::read(&path)
            .with_context(|| format!("cannot read update manifest {}", path.display()))?;
        if bytes.len() as u64 > MANIFEST_MAX_BYTES {
            bail!("update manifest is larger than 1 MiB");
        }
        return String::from_utf8(bytes).context("update manifest is not UTF-8");
    }
    let url = format!("{base}/latest/download/{MANIFEST_NAME}");
    let bytes = fetch_bytes(&url, MANIFEST_MAX_BYTES)?;
    String::from_utf8(bytes).context("update manifest is not UTF-8")
}

fn fetch_bytes(url: &str, limit: u64) -> anyhow::Result<Vec<u8>> {
    if !url_allowed(url) {
        bail!("refusing a non-HTTPS URL: {url}");
    }
    let agent = agent(std::time::Duration::from_secs(60));
    let response = agent
        .get(url)
        .set("Accept", "text/plain")
        .set("Accept-Encoding", "identity")
        .set("User-Agent", &user_agent())
        .call()
        .map_err(|err| anyhow!("cannot fetch {url}: {err}"))?;
    let mut bytes = Vec::new();
    response
        .into_reader()
        .take(limit + 1)
        .read_to_end(&mut bytes)
        .map_err(|err| anyhow!("cannot read {url}: {err}"))?;
    if bytes.len() as u64 > limit {
        bail!("response from {url} is larger than {limit} bytes");
    }
    Ok(bytes)
}

fn agent(overall: std::time::Duration) -> ureq::Agent {
    ureq::AgentBuilder::new()
        .timeout_connect(std::time::Duration::from_secs(10))
        .timeout_read(std::time::Duration::from_secs(120))
        .timeout(overall)
        .build()
}

fn user_agent() -> String {
    format!(
        "Trommel/{} (+https://github.com/nayvok/trommel)",
        crate::VERSION
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    fn release(version: &str, sha256: &str) -> Release {
        Release {
            version: Version::parse(version).unwrap(),
            deb_name: format!("trommel_{version}_{DEB_ARCH}.deb"),
            deb_url: format!(
                "{RELEASES_BASE}/download/v{version}/trommel_{version}_{DEB_ARCH}.deb"
            ),
            sha256: sha256.to_string(),
            release_url: format!("{RELEASES_BASE}/tag/v{version}"),
        }
    }

    fn digest(fill: char) -> String {
        fill.to_string().repeat(64)
    }

    #[test]
    fn parses_plain_and_v_prefixed_versions() {
        assert_eq!(
            Version::parse("0.8.2"),
            Some(Version {
                major: 0,
                minor: 8,
                patch: 2
            })
        );
        assert_eq!(
            Version::parse("v1.2.3").map(|v| v.to_string()),
            Some("1.2.3".into())
        );
        assert!(Version::parse("0.8.2\n").is_some());
        for bad in [
            "0.8",
            "0.8.2.1",
            "0.8.2-rc1",
            "0.8.2+build",
            "00.8.2",
            "v",
            "",
            "1.2.x",
        ] {
            assert!(Version::parse(bad).is_none(), "{bad:?} was accepted");
        }
    }

    #[test]
    fn versions_order_numerically() {
        let parse = |text| Version::parse(text).unwrap();
        assert!(parse("0.10.0") > parse("0.9.9"));
        assert!(parse("1.0.0") > parse("0.99.99"));
        assert_eq!(parse("0.8.2"), parse("v0.8.2"));
    }

    #[test]
    fn parses_the_released_manifest_shape() {
        let sha = digest('a');
        let text = format!(
            "{sha}  trommel_0.9.0_amd64.deb\n{sha}  trommel_amd64.deb\n{}  trommel-install.sh\n",
            digest('b')
        );
        let release = parse_manifest(&text, RELEASES_BASE).unwrap();
        assert_eq!(release.version.to_string(), "0.9.0");
        assert_eq!(release.deb_name, "trommel_0.9.0_amd64.deb");
        assert_eq!(release.sha256, sha);
        assert_eq!(
            release.deb_url,
            format!("{RELEASES_BASE}/download/v0.9.0/trommel_0.9.0_amd64.deb")
        );
        assert_eq!(release.release_url, format!("{RELEASES_BASE}/tag/v0.9.0"));
    }

    #[test]
    fn accepts_crlf_and_binary_markers() {
        let sha = digest('c');
        let text = format!("{sha} *trommel_1.2.3_amd64.deb\r\n");
        assert_eq!(
            parse_manifest(&text, RELEASES_BASE)
                .unwrap()
                .version
                .to_string(),
            "1.2.3"
        );
    }

    #[test]
    fn rejects_broken_manifests() {
        assert!(parse_manifest("", RELEASES_BASE).is_err());
        assert!(parse_manifest(
            &format!("{}  trommel_1.0.0_amd64.deb\n", digest('d')).replacen('d', "z", 1),
            RELEASES_BASE
        )
        .is_err());
        assert!(parse_manifest(
            &format!(
                "{}  trommel_1.0.0_amd64.deb\n{}  trommel_1.1.0_amd64.deb\n",
                digest('a'),
                digest('b')
            ),
            RELEASES_BASE
        )
        .is_err());
        assert!(parse_manifest(
            &format!(
                "{}  trommel_0.9.0_amd64.deb\n{}  trommel_amd64.deb\n",
                digest('a'),
                digest('b')
            ),
            RELEASES_BASE
        )
        .is_err());
        assert!(parse_manifest(
            &format!("{}  trommel_0.09.0_amd64.deb\n", digest('a')),
            RELEASES_BASE
        )
        .is_err());
        assert!(parse_manifest(
            &format!("{}  trommel_0.9.0_arm64.deb\n", digest('a')),
            RELEASES_BASE
        )
        .is_err());
    }

    #[test]
    fn decides_between_up_to_date_available_and_unsupported() {
        let current = Version::parse("0.8.2").unwrap();
        let newer = release("0.9.0", &digest('a'));
        assert!(matches!(
            decide(newer.clone(), current, "x86_64"),
            Availability::Available { .. }
        ));
        assert!(matches!(
            decide(newer.clone(), current, "aarch64"),
            Availability::Unsupported { .. }
        ));
        let same = release("0.8.2", &digest('a'));
        assert!(matches!(
            decide(same, current, "x86_64"),
            Availability::UpToDate { .. }
        ));
    }

    #[test]
    fn classifies_install_prefixes() {
        let home = Path::new("/home/user");
        assert_eq!(
            classify_install(Path::new("/usr/bin/trommel"), home),
            InstallKind::Package
        );
        assert_eq!(
            classify_install(Path::new("/home/user/.local/bin/trommel"), home),
            InstallKind::UserLocal
        );
        assert_eq!(
            classify_install(Path::new("/home/user/build/trommel"), home),
            InstallKind::Other
        );
    }

    #[test]
    fn quotes_the_install_command() {
        let command = install_command(Path::new("/tmp/a b/it's.deb"));
        assert_eq!(command, "sudo apt install '/tmp/a b/it'\\''s.deb'");
    }

    #[test]
    fn accepts_only_https_or_loopback_test_bases() {
        assert!(validate_base("https://example.com/releases").is_ok());
        assert!(validate_base("https://example.com/releases/").is_ok());
        assert!(validate_base("http://127.0.0.1:8123").is_ok());
        for bad in [
            "http://example.com",
            "http://127.0.0.1:8123@evil.example",
            "http://localhost:8123",
            "ftp://example.com",
            "https://",
            "https://example.com/a b",
        ] {
            assert!(validate_base(bad).is_err(), "{bad:?} was accepted");
        }
    }

    #[test]
    fn stores_a_verified_package_without_making_it_executable() {
        let directory =
            std::env::temp_dir().join(format!("trommel-update-store-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&directory);
        let bytes = b"!<arch>\ndebian-binary\n";
        let package = release("0.9.0", &hex_digest(bytes));
        let path = store_bytes(&bytes[..], &package, &directory).unwrap();
        assert!(path.is_file());
        assert_eq!(std::fs::read(&path).unwrap(), bytes);
        use std::os::unix::fs::PermissionsExt;
        assert_eq!(
            std::fs::metadata(&path).unwrap().permissions().mode() & 0o111,
            0
        );
        let _ = std::fs::remove_dir_all(&directory);
    }

    #[test]
    fn rejects_a_bad_digest_or_non_deb_payload() {
        let directory =
            std::env::temp_dir().join(format!("trommel-update-bad-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&directory);
        let bytes = b"!<arch>\ndebian-binary\n";
        let wrong = release("0.9.0", &digest('0'));
        assert!(store_bytes(bytes, &wrong, &directory).is_err());

        let html = b"<html>release page</html>";
        let valid = release("0.9.0", &hex_digest(html));
        assert!(store_bytes(html, &valid, &directory).is_err());
        let _ = std::fs::remove_dir_all(&directory);
    }

    #[test]
    fn the_workspace_version_is_parseable() {
        assert!(Version::parse(crate::VERSION).is_some());
    }

    /// Test helper mirroring `download_into`'s verification without a network.
    fn store_bytes(bytes: &[u8], release: &Release, directory: &Path) -> anyhow::Result<PathBuf> {
        let actual = hex_digest(bytes);
        if !actual.eq_ignore_ascii_case(&release.sha256) {
            bail!(
                "SHA-256 mismatch: expected {}, got {actual}",
                release.sha256
            );
        }
        if !deb_magic(bytes) {
            bail!("downloaded file is not a Debian package");
        }
        std::fs::create_dir_all(directory)?;
        let path = directory.join(&release.deb_name);
        std::fs::write(&path, bytes)?;
        Ok(path)
    }
}
