using Api.Services;
using Xunit;

namespace Api.Tests;

public class PasswordHasherTests
{
    [Fact]
    public void Hash_IsNotPlaintext_AndVerifies()
    {
        var hash = PasswordHasher.Hash("secret123");
        Assert.DoesNotContain("secret123", hash);
        Assert.True(PasswordHasher.Verify("secret123", hash));
    }

    [Fact]
    public void Verify_WrongPassword_ReturnsFalse()
    {
        Assert.False(PasswordHasher.Verify("wrong", PasswordHasher.Hash("secret123")));
    }

    [Fact]
    public void Hash_SamePasswordTwice_ProducesDifferentHashes()
    {
        Assert.NotEqual(PasswordHasher.Hash("abc123"), PasswordHasher.Hash("abc123"));
    }
}
