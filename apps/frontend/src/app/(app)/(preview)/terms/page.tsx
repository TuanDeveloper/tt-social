import { Metadata } from 'next';
import {
  CONTACT,
  LegalLink,
  LegalPage,
  LegalText,
} from '@gitroom/frontend/components/legal/legal.page';

export const metadata: Metadata = {
  title: 'Điều khoản dịch vụ | TT Social',
  description: 'Điều khoản khi dùng TT Social.',
};

const POSTIZ = 'https://github.com/gitroomhq/postiz-app';
const AGPL = 'https://www.gnu.org/licenses/agpl-3.0.html';
const YOUTUBE = 'https://www.youtube.com/t/terms';

const vi: LegalText = {
  title: 'Điều khoản dịch vụ',
  updated: 'Cập nhật ngày 27/12/2026',
  intro: (
    <p>
      Khi tạo tài khoản hoặc dùng TT Social (social.tuanmentor.com), do Tuấn Trần
      vận hành, bạn đồng ý với các điều khoản dưới đây.
    </p>
  ),
  sections: [
    {
      title: '1. Dịch vụ',
      body: (
        <p>
          TT Social giúp bạn soạn, hẹn giờ, đăng bài và xem số liệu trên các kênh
          mạng xã hội của bạn. Người vận hành có thể duyệt, từ chối hoặc tạm khóa
          tài khoản.
        </p>
      ),
    },
    {
      title: '2. Tài khoản của bạn',
      body: (
        <ul>
          <li>Bạn phải từ 16 tuổi trở lên và khai email đúng.</li>
          <li>Bạn tự giữ mật khẩu và chịu trách nhiệm về những gì đăng từ tài khoản của mình.</li>
          <li>Chỉ kết nối những kênh bạn sở hữu hoặc được phép quản lý.</li>
        </ul>
      ),
    },
    {
      title: '3. Nội dung của bạn',
      body: (
        <>
          <p>
            Nội dung vẫn là của bạn. Bạn chỉ cho phép chúng tôi lưu tạm, xử lý và
            gửi nội dung tới các kênh bạn chọn.
          </p>
          <p>
            Hãy giữ bản gốc của ảnh và video: bản trên máy chủ tự xóa sau khi
            đăng.
          </p>
        </>
      ),
    },
    {
      title: '4. Những việc không được làm',
      body: (
        <ul>
          <li>Đăng nội dung trái pháp luật, lừa đảo, hoặc vi phạm bản quyền của người khác.</li>
          <li>Đăng tin rác, tạo tương tác giả.</li>
          <li>Phá hoại, dò tìm lỗ hổng hoặc làm quá tải hệ thống.</li>
        </ul>
      ),
    },
    {
      title: '5. Điều khoản của các nền tảng',
      body: (
        <p>
          Bạn cần tuân theo quy định của từng nền tảng bạn đăng lên. Khi dùng
          tính năng YouTube, bạn đồng ý với{' '}
          <LegalLink href={YOUTUBE}>Điều khoản dịch vụ của YouTube</LegalLink>.
          Nền tảng có thể từ chối, gỡ bài hoặc thay đổi cách kết nối, và chúng tôi
          không kiểm soát được việc đó.
        </p>
      ),
    },
    {
      title: '6. Giới hạn trách nhiệm',
      body: (
        <p>
          Dịch vụ được cung cấp như hiện có. Chúng tôi cố gắng để bài đăng đúng
          giờ, nhưng không bảo đảm dịch vụ luôn hoạt động liên tục. Trong phạm vi
          pháp luật cho phép, chúng tôi không chịu trách nhiệm về thiệt hại gián
          tiếp như mất doanh thu do bài đăng trễ hoặc không đăng được.
        </p>
      ),
    },
    {
      title: '7. Ngừng sử dụng',
      body: (
        <p>
          Bạn có thể xóa tài khoản bất cứ lúc nào trong Cài đặt. Chúng tôi có thể
          khóa tài khoản vi phạm điều khoản này, hoặc ngừng dịch vụ.
        </p>
      ),
    },
    {
      title: '8. Phần mềm mã nguồn mở',
      body: (
        <p>
          TT Social được chỉnh sửa từ{' '}
          <LegalLink href={POSTIZ}>Postiz</LegalLink>, theo giấy phép{' '}
          <LegalLink href={AGPL}>AGPL-3.0</LegalLink>. Người dùng có quyền nhận mã
          nguồn của phiên bản đang chạy, miễn phí:{' '}
          <LegalLink href={CONTACT}>liên hệ</LegalLink> để nhận.
        </p>
      ),
    },
    {
      title: '9. Thay đổi, luật áp dụng và liên hệ',
      body: (
        <p>
          Khi điều khoản thay đổi, chúng tôi cập nhật ngày ở đầu trang. Điều khoản
          này theo pháp luật Việt Nam. Mọi câu hỏi, bạn{' '}
          <LegalLink href={CONTACT}>liên hệ với chúng tôi</LegalLink>. Xem thêm{' '}
          <LegalLink href="/privacy">Chính sách bảo mật</LegalLink>.
        </p>
      ),
    },
  ],
};

const en: LegalText = {
  title: 'Terms of Service',
  updated: 'Last updated: 27 December 2026',
  intro: (
    <p>
      By creating an account or using TT Social (social.tuanmentor.com), operated
      by Tuấn Trần, you agree to these terms.
    </p>
  ),
  sections: [
    {
      title: '1. The service',
      body: (
        <p>
          TT Social lets you write, schedule and publish posts and see statistics
          on your own social media channels. The operator may approve, refuse or
          suspend accounts.
        </p>
      ),
    },
    {
      title: '2. Your account',
      body: (
        <ul>
          <li>You must be at least 16 and give a correct email address.</li>
          <li>You keep your password safe and are responsible for what your account publishes.</li>
          <li>Only connect channels you own or are allowed to manage.</li>
        </ul>
      ),
    },
    {
      title: '3. Your content',
      body: (
        <>
          <p>
            Your content stays yours. You only allow us to store it temporarily,
            process it and send it to the channels you choose.
          </p>
          <p>
            Keep your original images and videos: the copies on the server are
            deleted after publishing.
          </p>
        </>
      ),
    },
    {
      title: '4. What is not allowed',
      body: (
        <ul>
          <li>Publishing illegal or fraudulent content, or content that infringes the rights of others.</li>
          <li>Spam or fake engagement.</li>
          <li>Attacking, probing or overloading the system.</li>
        </ul>
      ),
    },
    {
      title: '5. Platform terms',
      body: (
        <p>
          You must follow the rules of every platform you publish to. By using the
          YouTube features you agree to the{' '}
          <LegalLink href={YOUTUBE}>YouTube Terms of Service</LegalLink>. Platforms
          may refuse or remove posts or change how they connect, which we do not
          control.
        </p>
      ),
    },
    {
      title: '6. Limitation of liability',
      body: (
        <p>
          The service is provided as is. We try to publish on time but do not
          guarantee uninterrupted operation. To the extent the law allows, we are
          not liable for indirect damages such as lost income from a late or
          missing post.
        </p>
      ),
    },
    {
      title: '7. Ending the service',
      body: (
        <p>
          You can delete your account at any time in Settings. We may suspend
          accounts that break these terms, or discontinue the service.
        </p>
      ),
    },
    {
      title: '8. Open source software',
      body: (
        <p>
          TT Social is a modified version of{' '}
          <LegalLink href={POSTIZ}>Postiz</LegalLink>, licensed under{' '}
          <LegalLink href={AGPL}>AGPL-3.0</LegalLink>. Users have the right to
          receive the source code of the running version, free of charge:{' '}
          <LegalLink href={CONTACT}>contact us</LegalLink>.
        </p>
      ),
    },
    {
      title: '9. Changes, governing law and contact',
      body: (
        <p>
          When these terms change, we update the date at the top of the page. They
          are governed by the laws of Vietnam. For any question,{' '}
          <LegalLink href={CONTACT}>contact us</LegalLink>. See also the{' '}
          <LegalLink href="/privacy">Privacy Policy</LegalLink>.
        </p>
      ),
    },
  ],
};

export default function Page() {
  return <LegalPage vi={vi} en={en} />;
}
