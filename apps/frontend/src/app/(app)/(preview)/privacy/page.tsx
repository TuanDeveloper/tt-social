import { Metadata } from 'next';
import {
  CONTACT,
  LegalLink,
  LegalPage,
  LegalText,
} from '@gitroom/frontend/components/legal/legal.page';

export const metadata: Metadata = {
  title: 'Chính sách bảo mật | TT Social',
  description:
    'TT Social lưu dữ liệu gì, dùng vào việc gì và cách yêu cầu xóa.',
};

const GOOGLE_POLICY =
  'https://developers.google.com/terms/api-services-user-data-policy';

const vi: LegalText = {
  title: 'Chính sách bảo mật',
  updated: 'Cập nhật ngày 27/12/2026',
  intro: (
    <p>
      TT Social (social.tuanmentor.com) giúp bạn soạn, hẹn giờ và đăng bài lên
      các kênh mạng xã hội của chính bạn. Trang này do Tuấn Trần vận hành. Dưới
      đây là những gì chúng tôi lưu, lý do lưu và cách bạn yêu cầu xóa.
    </p>
  ),
  sections: [
    {
      title: '1. Dữ liệu chúng tôi lưu',
      body: (
        <ul>
          <li>
            <b>Tài khoản:</b> email, tên và mật khẩu đã mã hóa một chiều. Nếu bạn
            đăng nhập bằng Google, chúng tôi nhận email và mã tài khoản Google,
            không nhận mật khẩu.
          </li>
          <li>
            <b>Đăng ký:</b> địa chỉ IP và loại trình duyệt lúc tạo tài khoản, để
            chống lạm dụng.
          </li>
          <li>
            <b>Kênh bạn kết nối:</b> tên, ảnh đại diện, mã kênh và mã truy cập do
            nền tảng cấp sau khi bạn đồng ý.
          </li>
          <li>
            <b>Bài viết:</b> nội dung, giờ đăng, đường dẫn bài và số liệu như lượt
            xem, lượt thích.
          </li>
          <li>
            <b>Ảnh và video:</b> chỉ giữ tạm để đăng, xem mục 4.
          </li>
          <li>
            <b>Cookie:</b> chỉ dùng để giữ đăng nhập và nhớ lựa chọn của bạn.
          </li>
        </ul>
      ),
    },
    {
      title: '2. Chúng tôi dùng dữ liệu để làm gì',
      body: (
        <>
          <p>
            Chỉ để chạy các tính năng bạn dùng: đăng nhập, đăng bài đúng giờ lên
            kênh bạn chọn, và hiện số liệu của kênh cho bạn xem.
          </p>
          <p>
            Chúng tôi không bán dữ liệu, không dùng cho quảng cáo và không dùng
            để huấn luyện trí tuệ nhân tạo.
          </p>
        </>
      ),
    },
    {
      title: '3. Dữ liệu từ Google và YouTube',
      body: (
        <>
          <p>
            Khi bạn kết nối YouTube, TT Social dùng YouTube API Services để tải
            video bạn chọn lên kênh của bạn, đọc thông tin kênh và số liệu. Chúng
            tôi không làm gì khác trên kênh khi bạn không yêu cầu.
          </p>
          <p>
            Việc dùng dữ liệu nhận từ Google API tuân theo{' '}
            <LegalLink href={GOOGLE_POLICY}>
              Chính sách dữ liệu người dùng của Google API
            </LegalLink>
            , gồm cả yêu cầu Sử dụng giới hạn (Limited Use). Xem thêm{' '}
            <LegalLink href="https://policies.google.com/privacy">
              Chính sách bảo mật của Google
            </LegalLink>
            .
          </p>
          <p>
            Bạn có thể rút quyền bất cứ lúc nào tại{' '}
            <LegalLink href="https://myaccount.google.com/permissions">
              trang quyền truy cập của tài khoản Google
            </LegalLink>
            .
          </p>
        </>
      ),
    },
    {
      title: '4. Giữ dữ liệu bao lâu',
      body: (
        <ul>
          <li>Ảnh, video của bài đã đăng: xóa sau khoảng 24 giờ, chỉ giữ một ảnh bìa nhỏ.</li>
          <li>Ảnh, video của bài đăng lỗi hoặc không dùng tới: xóa sau khoảng 7 ngày.</li>
          <li>Tài khoản, kênh và bài viết: giữ tới khi bạn xóa.</li>
          <li>Bản sao lưu: giữ khoảng 14 bản gần nhất rồi tự xóa.</li>
        </ul>
      ),
    },
    {
      title: '5. Ai nhận được dữ liệu',
      body: (
        <ul>
          <li>
            Nền tảng bạn chọn để đăng, ví dụ YouTube, TikTok, Facebook. Bài của
            bạn được gửi tới đó theo yêu cầu của bạn.
          </li>
          <li>Cloudflare, đơn vị truyền tải và bảo vệ trang web.</li>
          <li>Cơ quan nhà nước, khi pháp luật bắt buộc.</li>
        </ul>
      ),
    },
    {
      title: '6. Bảo vệ dữ liệu',
      body: (
        <p>
          Kết nối tới trang luôn được mã hóa (HTTPS), và chỉ người vận hành vào
          được máy chủ. Không hệ thống nào an toàn tuyệt đối; nếu có sự cố ảnh
          hưởng tới bạn, chúng tôi sẽ báo cho bạn.
        </p>
      ),
    },
    {
      title: '7. Xem, ngắt kết nối và xóa dữ liệu',
      body: (
        <>
          <p>
            Bạn có thể gỡ từng kênh, hoặc xóa tài khoản trong{' '}
            <b>Cài đặt → Cài đặt chung</b>. Khi đó tài khoản không dùng được nữa,
            email và tên được thay bằng mã không đọc được.
          </p>
          <p>
            Muốn xem dữ liệu của mình, hoặc xóa hẳn mọi bản ghi còn lại, bạn{' '}
            <LegalLink href={CONTACT}>liên hệ với chúng tôi</LegalLink>. Chúng tôi
            xử lý trong vòng 30 ngày.
          </p>
        </>
      ),
    },
    {
      title: '8. Trẻ em và thay đổi',
      body: (
        <>
          <p>TT Social không dành cho người dưới 16 tuổi.</p>
          <p>
            Khi chính sách này thay đổi, chúng tôi cập nhật ngày ở đầu trang.
          </p>
        </>
      ),
    },
  ],
};

const en: LegalText = {
  title: 'Privacy Policy',
  updated: 'Last updated: 27 December 2026',
  intro: (
    <p>
      TT Social (social.tuanmentor.com) lets you write, schedule and publish
      posts to your own social media channels. It is operated by Tuấn Trần. This
      page explains what we store, why, and how to have it deleted.
    </p>
  ),
  sections: [
    {
      title: '1. What we store',
      body: (
        <ul>
          <li>
            <b>Account:</b> email, name and a one-way hash of your password. If
            you sign in with Google we receive your email and Google account ID,
            never your password.
          </li>
          <li>
            <b>Sign-up:</b> the IP address and browser type used to create the
            account, to prevent abuse.
          </li>
          <li>
            <b>Channels you connect:</b> name, picture, channel ID and the access
            tokens the platform issues after you agree.
          </li>
          <li>
            <b>Posts:</b> content, publishing time, link and statistics such as
            views and likes.
          </li>
          <li>
            <b>Images and videos:</b> kept temporarily to publish them, see
            section 4.
          </li>
          <li>
            <b>Cookies:</b> only to keep you signed in and remember your choices.
          </li>
        </ul>
      ),
    },
    {
      title: '2. How we use it',
      body: (
        <>
          <p>
            Only to run the features you use: signing in, publishing on time to
            the channels you choose, and showing you the statistics of your
            channels.
          </p>
          <p>
            We do not sell data, use it for advertising, or use it to train AI
            models.
          </p>
        </>
      ),
    },
    {
      title: '3. Google and YouTube data',
      body: (
        <>
          <p>
            When you connect YouTube, TT Social uses YouTube API Services to
            upload the videos you choose to your channel and to read your channel
            information and statistics. We do nothing else on your channel unless
            you ask for it.
          </p>
          <p>
            TT Social&apos;s use and transfer of information received from Google
            APIs adheres to the{' '}
            <LegalLink href={GOOGLE_POLICY}>
              Google API Services User Data Policy
            </LegalLink>
            , including the Limited Use requirements. See also the{' '}
            <LegalLink href="https://policies.google.com/privacy">
              Google Privacy Policy
            </LegalLink>
            .
          </p>
          <p>
            You can revoke access at any time on the{' '}
            <LegalLink href="https://myaccount.google.com/permissions">
              Google account permissions page
            </LegalLink>
            .
          </p>
        </>
      ),
    },
    {
      title: '4. How long we keep it',
      body: (
        <ul>
          <li>Media of published posts: deleted after about 24 hours, only a small cover image stays.</li>
          <li>Media of failed or unused posts: deleted after about 7 days.</li>
          <li>Account, channels and posts: until you delete them.</li>
          <li>Backups: about the 14 most recent, then deleted automatically.</li>
        </ul>
      ),
    },
    {
      title: '5. Who receives it',
      body: (
        <ul>
          <li>
            The platforms you publish to, such as YouTube, TikTok or Facebook, at
            your request.
          </li>
          <li>Cloudflare, which delivers and protects the website.</li>
          <li>Public authorities, where the law requires it.</li>
        </ul>
      ),
    },
    {
      title: '6. How we protect it',
      body: (
        <p>
          Connections are always encrypted (HTTPS) and only the operator can
          access the server. No system is perfectly secure; if an incident affects
          you, we will tell you.
        </p>
      ),
    },
    {
      title: '7. Access, disconnection and deletion',
      body: (
        <>
          <p>
            You can remove a channel, or delete your account under{' '}
            <b>Settings → General settings</b>. The account then stops working and
            its email and name are replaced with unreadable codes.
          </p>
          <p>
            To see your data, or to have every remaining record erased,{' '}
            <LegalLink href={CONTACT}>contact us</LegalLink>. We act on requests
            within 30 days.
          </p>
        </>
      ),
    },
    {
      title: '8. Children and changes',
      body: (
        <>
          <p>TT Social is not intended for people under 16.</p>
          <p>
            When this policy changes, we update the date at the top of the page.
          </p>
        </>
      ),
    },
  ],
};

export default function Page() {
  return <LegalPage vi={vi} en={en} />;
}
